/* ============================================================
   VISUAL · IN DIRETTA: la scheda per scegliere a mano cosa va in onda.
   Ogni visual ha la sua anteprima: tocchi e va in onda subito
   (con una canzone, dal vivo, in VOCE). TIENI: resta in onda finche'
   non premi REGIA AUTOMATICA. Il pallino nell'angolo: se la regia
   automatica la puo' scegliere da sola.
   Le anteprime si fanno da sole (i disegni di liminal.exe disegnati
   in piccolo, i simboli dal loro fotogramma) e restano nel browser.
   ============================================================ */
(function () {
  'use strict';
  var M = window.MONTATORE, $ = function (id) { return document.getElementById(id); };
  var G = $('vd-griglia'); if (!M || !G || !M.mandaInOnda) return;
  var VA = window.VisualAscii, LS = window.LiminalStoria;
  var CHIAVE = 'montatore-anteprime-1', ANTE = {};
  try { ANTE = JSON.parse(localStorage.getItem(CHIAVE) || '{}') || {}; } catch (e) { ANTE = {}; }
  function salvaAnte() { try { localStorage.setItem(CHIAVE, JSON.stringify(ANTE)); } catch (e) { /* pieno: restano solo in memoria */ } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function asc(n) { return !!(VA && VA.e && VA.e(n)); }

  /* ---- le voci: la bocca di Radio KaOsS, i disegni di liminal.exe, le visual in simboli ---- */
  function voci() {
    return [{ n: 'radio', nome: 'Radio KaOsS · la bocca', tipo: 'radio' }].concat(M.disegni().map(function (d) {
      return { n: d.n, nome: String(d.nome || d.n).replace(/^◆\s*/, ''), tipo: d.ascii ? 'simboli' : 'disegni', umore: d.umore };
    }));
  }
  var filtro = 'tutte', cerca = '', carte = {};
  function inRegia(n) { return M.acceso(n); }
  function disegna() {
    G.innerHTML = ''; carte = {};
    voci().forEach(function (v) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'vd-c vd-' + v.tipo; b.dataset.n = v.n;
      b.title = v.nome + (v.umore ? ' · ' + v.umore : '') + ' — tocca: va in onda';
      b.innerHTML = '<span class="vd-img"></span><span class="vd-nome">' + esc(v.nome) + '</span>' +
        '<span class="vd-tipo">' + (v.tipo === 'simboli' ? 'SIMBOLI' : v.tipo === 'radio' ? 'RADIO' : 'DISEGNO') + '</span>' +
        '<i class="vd-in" title="nella regia automatica (tocca per togliere / rimettere)">●</i>';
      b.querySelector('.vd-in').addEventListener('click', function (e) {
        e.stopPropagation();
        M.accendi(v.n, !inRegia(v.n));
        if (window.__ridisegnaDisegni) window.__ridisegnaDisegni();
        segna();
      });
      b.addEventListener('click', function () { manda(v.n); });
      G.appendChild(b); carte[v.n] = { el: b, v: v };
      mettiAnte(v.n);
    });
    filtra(); segna();
  }
  function mettiAnte(n) {
    var c = carte[n]; if (!c) return;
    var im = c.el.querySelector('.vd-img');
    if (n === 'radio') { im.classList.add('radio'); im.innerHTML = '<svg viewBox="0 0 60 34"><path d="M6 17C16 4 44 4 54 17C44 30 16 30 6 17Z" fill="none" stroke="#e8231c" stroke-width="2"/><path d="M14 17C22 12 38 12 46 17C38 22 22 22 14 17Z" fill="#e8231c"/></svg>'; return; }
    if (ANTE[n]) { im.style.backgroundImage = 'url(' + ANTE[n] + ')'; im.classList.remove('manca'); im.textContent = ''; }
    else { im.classList.add('manca'); im.textContent = asc(n) ? 'anteprima quando è scaricata' : 'preparo l\'anteprima…'; }
  }
  function filtra() {
    for (var n in carte) {
      var c = carte[n], v = c.v, ok = true;
      if (filtro === 'disegni') ok = v.tipo === 'disegni' || v.tipo === 'radio';
      else if (filtro === 'simboli') ok = v.tipo === 'simboli';
      else if (filtro === 'regia') ok = inRegia(n);
      if (ok && cerca) ok = v.nome.toLowerCase().indexOf(cerca) >= 0;
      c.el.hidden = !ok;
    }
  }
  $('vd-f').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    filtro = b.dataset.f;
    this.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
    filtra();
  });
  $('vd-cerca').addEventListener('input', function () { cerca = this.value.trim().toLowerCase(); filtra(); });

  /* ---- in onda ---- */
  // DUE MODI SOLI: REGIA AUTOMATICA (sceglie e cambia da sola) oppure TIENI (quella che tocchi resta in onda finche'
  // non premi REGIA AUTOMATICA). Toccare una visual = tenerla. Si parte sempre dalla regia automatica.
  var tieni = $('vd-tieni');
  try { localStorage.removeItem('montatore-tieni'); } catch (e) { }
  tieni.onchange = function () {
    if (!tieni.checked) M.tieni(null);
    else { var n = M.visualOra(); if (n) M.tieni(n); else tieni.checked = false; }
    segna();
  };
  function manda(n) {
    var ok = M.tieni(n);
    if (!ok && !M.traccia()) avviso('Niente in onda: carica una canzone in MUSICA (o apri la VOCE, o il live) e poi scegli la visual.');
    segna();
  }
  $('vd-auto').onclick = function () { M.tieni(null); tieni.checked = false; segna(); };
  var stato = $('vd-ora-stato'), avvisoFino = 0;
  function avviso(t) { stato.textContent = t; stato.classList.add('avviso'); avvisoFino = performance.now() + 4000; }
  var primaOra = null, primaTenuta = null;
  function segna() {
    var ora = M.visualOra(), ten = M.tieni();
    for (var n in carte) {
      var el = carte[n].el;
      el.classList.toggle('ora', n === ora);
      el.classList.toggle('tenuta', n === ten);
      el.classList.toggle('fuori', n !== 'radio' && !inRegia(n));
    }
    if (ora !== primaOra || ten !== primaTenuta) {
      primaOra = ora; primaTenuta = ten;
      var c = ora && carte[ora];
      $('vd-ora-nome').textContent = c ? c.v.nome : (ora ? ora : '—');
      var im = $('vd-ora-img'); im.style.backgroundImage = ora && ANTE[ora] ? 'url(' + ANTE[ora] + ')' : 'none';
      im.classList.toggle('radio', ora === 'radio');
    }
    if (performance.now() > avvisoFino) {
      stato.classList.remove('avviso');
      var voceFissa = M.modo() === 'voce' && ora && ora !== 'radio';
      stato.textContent = ten ? 'TIENI: resta questa finché premi REGIA AUTOMATICA'
        : !M.traccia() ? 'niente in onda (carica una canzone, o apri voce / live)' : M.modo() === 'voce' ? 'REGIA AUTOMATICA: in VOCE sullo schermo c\'è chi parla · tocca una visual per tenerla' : 'REGIA AUTOMATICA: cambia da sola a tempo · tocca una visual per tenerla';
    }
    tieni.checked = !!ten;
    $('vd-auto').classList.toggle('on', !ten); $('vd-auto').classList.remove('spento');
  }
  setInterval(function () { if ($('p-visual').classList.contains('on')) segna(); }, 300);

  /* ---- tasti: ← → la precedente / la successiva tra quelle visibili (solo con la scheda VISUAL aperta) ---- */
  document.addEventListener('keydown', function (e) {
    if (!$('p-visual').classList.contains('on')) return;
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'checkbox') return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    var vis = Array.prototype.filter.call(G.children, function (x) { return !x.hidden; }); if (!vis.length) return;
    var i = vis.findIndex(function (x) { return x.classList.contains('ora'); });
    var j = i < 0 ? 0 : (i + (e.key === 'ArrowRight' ? 1 : -1) + vis.length) % vis.length;
    e.preventDefault(); manda(vis[j].dataset.n); vis[j].scrollIntoView({ block: 'nearest' });
  });

  /* ---- le anteprime: una alla volta, solo con la scheda aperta ---- */
  var AW = 192, AH = 108, coda = [], lavora = false;
  function fotoDa(src) {
    var c = document.createElement('canvas'); c.width = AW; c.height = AH; var x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, AW, AH);
    if (src) { var r = Math.max(AW / src.width, AH / src.height), w = src.width * r, h = src.height * r; x.drawImage(src, (AW - w) / 2, (AH - h) / 2, w, h); }
    return c.toDataURL('image/jpeg', 0.62);
  }
  function anteDisegno(n) {   // la scena di liminal.exe, in piccolo, in una pagina nascosta tutta sua
    return new Promise(function (ok) {
      if (!LS || !LS.avvia) return ok(null);
      var W = 320, H = 180, L = document.createElement('div');
      L.style.cssText = 'position:fixed;left:0;top:0;width:' + W + 'px;height:' + H + 'px;overflow:hidden;visibility:hidden;z-index:-2;pointer-events:none';
      var pag = document.createElement('div'); pag.className = 'pagina'; pag.style.cssText = 'position:absolute;left:0;top:0;width:' + W + 'px';
      var sez = document.createElement('section'); sez.dataset.n = n; sez.style.cssText = 'display:block;height:' + H * 3 + 'px';
      pag.appendChild(sez); L.appendChild(pag); document.body.appendChild(L);
      pag.style.transform = 'translateY(-' + Math.round(H * 1.1) + 'px)';
      var ST = null; try { ST = LS.avvia({ L: L, sezioni: [sez], guasto: function () { return 0.04; } }); } catch (e) { ST = null; }
      setTimeout(function () {
        var cv = L.querySelector('canvas.storia'), url = null;
        try { url = cv ? fotoDa(cv) : null; } catch (e) { url = null; }
        try { if (ST && ST.ferma) ST.ferma(); } catch (e) { }
        L.remove(); ok(url);
      }, 650);
    });
  }
  function anteSimboli(n) {   // la visual in simboli: un fotogramma a meta', se e' gia' nel browser (non si scarica apposta)
    return VA.stati().then(function (L) {
      var v = L.filter(function (x) { return x.n === n; })[0];
      if (!v || !(v.browser || v.aperta)) return null;
      return VA.prepara(n).then(function () {
        var c = VA.tela(n, Math.max(0.5, (v.durata || 2) * 0.45), 320, 180, 0.5);
        return c ? fotoDa(c) : null;
      });
    })['catch'](function () { return null; });
  }
  function prossima() {
    if (lavora) return;
    if (!$('p-visual').classList.contains('on')) return;
    var n = coda.shift(); if (n == null) return;
    if (ANTE[n] || !carte[n]) { prossima(); return; }
    lavora = true;
    (asc(n) ? anteSimboli(n) : anteDisegno(n)).then(function (url) {
      lavora = false;
      if (url) { ANTE[n] = url; salvaAnte(); mettiAnte(n); if (n === M.visualOra()) primaOra = null; }
      setTimeout(prossima, 60);
    });
  }
  function riempiCoda() {
    coda = voci().map(function (v) { return v.n; }).filter(function (n) { return n !== 'radio' && !ANTE[n]; });
    // prima i disegni (si fanno sempre), poi i simboli gia' scaricati
    coda.sort(function (a, b) { return asc(a) - asc(b); });
    prossima();
  }
  // quando la scheda si apre (o quando arrivano nuove visual scaricate) si riprende
  new MutationObserver(function () { if ($('p-visual').classList.contains('on')) { segna(); if (!lavora) riempiCoda(); } })
    .observe($('p-visual'), { attributes: true, attributeFilter: ['class'] });
  setInterval(function () { if ($('p-visual').classList.contains('on') && !lavora && !coda.length) riempiCoda(); }, 15000);

  disegna();
  // la griglia dei disegni di prima (nascosta) resta per chi la usa: quando cambia, si rifanno i pallini
  var vecchia = window.__ridisegnaDisegni;
  window.__ridisegnaDisegni = function () { if (vecchia) vecchia(); segna(); filtra(); };
  M.ridisegnaVisual = disegna;
})();
