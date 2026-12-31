/* ============================================================
   NOME E LINGUA — una scelta sola per tutto il sito.
   Si carica in <head>, prima di preferenze.js. Il nome e la lingua
   si scelgono dal menu di ogni gioco (menu-rosso.js, kaoss3d/menu.js
   e i menu delle altre pagine) e restano su questo dispositivo.

     Profilo.nome                il nome, '' se non c'e'
     Profilo.lingua              'it' · 'en'
     Profilo.riempi(el)          la pagina «nome e lingua» dentro a un menu
     Profilo.apri()              la stessa cosa in una finestrella, per chi non ha un menu
     tr('frase')                 la frase nella lingua scelta (in italiano torna com'e')
     <button data-profilo>       un bottone che apre la finestrella, senza altro codice
     evento 'profilo' su window  e' cambiato qualcosa

   COME TRADUCE. Il sito e' scritto in italiano e resta cosi': l'inglese
   sta in lingue/en-*.js, frase per frase, e si carica solo se serve.
   Con l'inglese acceso si traduce quello che arriva a schermo: il testo
   della pagina (un osservatore), le scritte disegnate sulle tele, la voce.
   In un dizionario {0} {1} sono i pezzi che cambiano: «livello {0}».
   Le frasi che una pagina spezza da sola (a capo, a macchina da scrivere)
   passano prima da tr().
     data-parti="3d pianeta"     quali dizionari, oltre a en-comune
     data-no-lingua              su un elemento: li' dentro non si tocca niente
   Quello che manca: apri la pagina con ?lingua=prova e guarda Profilo.mancano.
   I dizionari si controllano con: node tools/lingue.mjs
   ============================================================ */
(function () {
  'use strict';
  if (window.Profilo) return;
  var io = document.currentScript, base = new URL('.', io.src), V = (io.src.split('?v=')[1] || '1').split('&')[0];
  var PARTI = ['comune'].concat((io.getAttribute('data-parti') || '').split(/\s+/).filter(Boolean));
  var K_L = 'cosmo_lang', K_N = 'eb/nome', PROVA = /[?&]lingua=prova\b/.test(location.search);
  function leggi(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function scrivi(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { } }
  var l = PROVA || leggi(K_L) === 'en' ? 'en' : 'it', nome = leggi(K_N).slice(0, 28), dipinto = l;   // dipinto: la lingua con cui sono nate le tele di questa pagina

  /* ================= IL DIZIONARIO ================= */
  var D = Object.create(null), B = Object.create(null), M = [], memo = new Map(), mancano = new Set(), caricati = false;
  function dizionario(o) {
    for (var k in o) {
      if (/\{\d\}/.test(k)) {
        var pezzi = k.split(/\{\d\}/), lungo = pezzi.reduce(function (a, b) { return b.length > a.length ? b : a; }, '').trim();
        M.push({ ordine: k.match(/\{\d\}/g).map(function (x) { return +x[1]; }), re: new RegExp('^' + pezzi.map(function (p) { return p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('([\\s\\S]*?)') + '$'), lungo: lungo, en: o[k], peso: k.replace(/\{\d\}/g, '').length });
      } else { D[k] = o[k]; var m = k.toLowerCase(); if (!(m in B)) B[m] = o[k]; }
    }
    M.sort(function (a, b) { return b.peso - a.peso; }); memo.clear();
  }
  var LETTERE = /[a-zà-ù]{2}/i;
  function come(k, en) { return k.length > 1 && k === k.toUpperCase() ? en.toUpperCase() : k[0] !== k[0].toLowerCase() ? en[0].toUpperCase() + en.slice(1) : en; }   // MAIUSCOLO resta MAIUSCOLO
  function intera(k) {
    var e = D[k]; if (e !== undefined) return e;
    e = B[k.toLowerCase()]; if (e !== undefined) return come(k, e);
    for (var i = 0; i < M.length; i++) { var p = M[i]; if (p.lungo && k.indexOf(p.lungo) < 0) continue; var m = p.re.exec(k); if (m) return p.en.replace(/\{(\d)\}/g, function (_, n) { return t(m[p.ordine.indexOf(+n) + 1] || ''); }); }
  }
  function trova(s) {
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), k = m[2].replace(/\s+/g, ' '), e = intera(k);
    if (e === undefined) { var u = /^([^a-zà-ù0-9]+)?([\s\S]*?)([^a-zà-ù0-9]+)?$/i.exec(k); if (u && u[2] && u[2] !== k) { e = intera(u[2]); if (e !== undefined) e = (u[1] || '') + e + (u[3] || ''); } }   // «» : … → attorno
    if (e === undefined) { var h = /^([^a-zà-ù0-9]+)([\s\S]+)$/i.exec(k); if (h) { e = intera(h[2]); if (e !== undefined) e = h[1] + e; } }   // solo davanti: «> memoria ... ok (si)»
    if (e === undefined) { var c = / · |\n| — | \/ |\. (?=[A-ZÀ-Ù«])/, x = c.test(m[2]); if (x) { var q = m[2].split(/( · |\n| — | \/ |\. (?=[A-ZÀ-Ù«]))/), r = q.map(function (y, i) { return i % 2 ? y : t(y); }).join(''); if (r !== m[2]) return m[1] + r + m[3]; } }
    if (e === undefined) { if (PROVA && !/^[\d\s.,:%+-]*$/.test(k)) mancano.add(k); return s; }
    return m[1] + e + m[3];
  }
  function t(s) {
    if (l !== 'en' || typeof s !== 'string' || !LETTERE.test(s)) return s;
    var c = memo.get(s); if (c !== undefined) return c; c = trova(s); if (memo.size > 8000) memo.clear(); memo.set(s, c); return c;
  }

  /* ================= LA PAGINA ================= */
  var nodi = new WeakMap(), attributi = ['title', 'aria-label', 'placeholder', 'alt', 'data-dice'], oss = null, radici = new Set([document]);
  var fuori = function (e) { return !e || /^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/.test(e.nodeName) || (e.closest && e.closest('[data-no-lingua]')); };
  function testo(n) {
    var v = n.nodeValue; if (!v || !LETTERE.test(v)) return; var o = nodi.get(n);
    if (l === 'en') { if (o && o.en === v) return; var e = t(v); if (e !== v && !fuori(n.parentNode)) { nodi.set(n, { it: v, en: e }); n.nodeValue = e; } }
    else if (o && o.en === v) { nodi.delete(n); n.nodeValue = o.it; }
  }
  function attr(el) {
    for (var i = 0; i < attributi.length; i++) { var a = attributi[i], v = el.getAttribute(a); if (!v) continue; var o = nodi.get(el) || {};
      if (l === 'en') { if (o[a] && o[a].en === v) continue; var e = t(v); if (e !== v) { o[a] = { it: v, en: e }; nodi.set(el, o); el.setAttribute(a, e); } }
      else if (o[a] && o[a].en === v) { el.setAttribute(a, o[a].it); delete o[a]; } }
  }
  function ramo(n) {
    if (n.nodeType === 3) { testo(n); return; } if (n.nodeType !== 1 && n.nodeType !== 9 && n.nodeType !== 11) return; if (n.nodeType === 1) { if (fuori(n)) return; attr(n); }
    var w = document.createTreeWalker(n, 5, { acceptNode: function (x) { return x.nodeType === 1 && (/^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/.test(x.nodeName) || x.hasAttribute('data-no-lingua')) ? 2 : 1; } }), x; while ((x = w.nextNode())) x.nodeType === 3 ? testo(x) : attr(x);
  }
  /* il testo italiano di un elemento, anche se a schermo e' gia' in inglese: per chi riconosce una scheda dal suo titolo */
  function originale(el) { if (!el) return ''; var w = document.createTreeWalker(el, 4), s = '', x; while ((x = w.nextNode())) { var o = nodi.get(x); s += o && o.en === x.nodeValue ? o.it : x.nodeValue; } return s; }
  function titolo() { var e = document.querySelector('title'); if (e && e.firstChild) testo(e.firstChild); }
  function guarda() {
    if (!oss) oss = new MutationObserver(function (L) { for (var i = 0; i < L.length; i++) { var m = L[i]; if (m.type === 'childList') { for (var j = 0; j < m.addedNodes.length; j++) { var a = m.addedNodes[j]; if (a.isConnected && !fuori(a.nodeType === 1 ? a : a.parentNode)) ramo(a); } } else if (m.type === 'characterData') testo(m.target); else attr(m.target); } });
    radici.forEach(function (r) { oss.observe(r, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: attributi }); });
  }
  /* per chi disegna dentro a una shadow root (preferenze.js) */
  function osserva(r) { radici.add(r); if (l === 'en') { ramo(r); if (oss) oss.observe(r, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: attributi }); } }

  /* le tele e la voce: si agganciano la prima volta che serve l'inglese */
  var agganciati = false;
  function aggancia() {
    if (agganciati) return; agganciati = true;
    [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D].forEach(function (C) { if (C) ['fillText', 'strokeText', 'measureText'].forEach(function (f) { var vera = C.prototype[f]; C.prototype[f] = function (s) { if (l === 'en') arguments[0] = t(String(s)); return vera.apply(this, arguments); }; }); });
    ['confirm', 'alert'].forEach(function (f) { var vera = window[f]; if (vera) window[f] = function (s) { return vera.call(window, l === 'en' && typeof s === 'string' ? t(s) : s); }; });
    if (window.speechSynthesis && window.SpeechSynthesis) { var parla = SpeechSynthesis.prototype.speak; SpeechSynthesis.prototype.speak = function (u) { if (l === 'en' && u) { var e = t(u.text); if (e !== u.text) { u.text = e; u.lang = 'en-GB'; u.voice = null; } } return parla.call(this, u); }; }
  }
  function accendi() { document.documentElement.lang = l; if (l === 'en') { aggancia(); guarda(); } else if (oss) oss.disconnect(); radici.forEach(ramo); titolo(); }

  /* ================= SCEGLIERE ================= */
  function avvisa(che) { try { window.dispatchEvent(new CustomEvent('profilo', { detail: { che: che, nome: nome, lingua: l } })); } catch (e) { } }
  function metti(n) { n = String(n || '').replace(/\s+/g, ' ').trim().slice(0, 28); if (n === nome) return; nome = n; scrivi(K_N, n); avvisa('nome'); }
  function scegli(x, zitto) {
    x = x === 'en' ? 'en' : 'it'; if (!zitto) scrivi(K_L, x); if (x === l) return Promise.resolve(); l = x; memo.clear();
    var poi = function () { accendi(); avvisa('lingua'); };
    if (l !== 'en' || caricati) { poi(); return Promise.resolve(); }
    caricati = true; return Promise.all(PARTI.map(function (p) { return new Promise(function (ok) { var s = document.createElement('script'); s.src = new URL('lingue/en-' + p + '.js?v=' + V, base).href; s.onload = s.onerror = ok; document.head.appendChild(s); }); })).then(poi);
  }
  addEventListener('storage', function (e) { if (e.key === K_L) scegli(e.newValue === 'en' ? 'en' : 'it', true); else if (e.key === K_N) { nome = e.newValue || ''; avvisa('nome'); } });

  /* ================= LA PAGINA DEL MENU ================= */
  var CSS = '.pf{max-width:560px;font-size:17px;line-height:1.5}.pf h2{margin:0 0 6px}.pf p{margin:8px 0}.pf .pf-r{margin:22px 0 0}.pf .pf-r>span,.pf .pf-r>label{display:block;font-size:12px;letter-spacing:.26em;text-transform:uppercase;color:#ff6a52;margin:0 0 9px}' +
    '.pf input{box-sizing:border-box;width:min(340px,100%);padding:11px 13px;font:inherit;font-size:19px;color:#fff;background:rgba(0,0,0,.45);border:1px solid rgba(235,228,209,.35);border-radius:3px;outline:none;user-select:text;-webkit-user-select:text}.pf input:focus{border-color:#ff6a52}.pf input::placeholder{color:rgba(235,228,209,.4)}' +
    '.pf .pf-r>.pf-d{display:inline-block;min-height:1.5em;margin:0 0 0 12px;font-size:14px;letter-spacing:0;text-transform:none;color:inherit;opacity:.75}.pf .pf-l{display:flex;gap:10px;flex-wrap:wrap}.pf button{all:unset;box-sizing:border-box;cursor:pointer;padding:10px 20px;border:1px solid rgba(235,228,209,.32);border-radius:3px;font:inherit;color:#ebe4d1}.pf button:hover,.pf button:focus-visible{border-color:#ff6a52;color:#fff}.pf button.si{background:#c4211c;border-color:#c4211c;color:#fff}.pf .pf-n{font-size:14px;opacity:.75}.pf .pf-n button{padding:4px 12px;margin-left:6px;font-size:14px}' +
    '#profiloV{position:fixed;inset:0;z-index:2147483646;display:grid;place-items:center;padding:18px;box-sizing:border-box;background:rgba(4,2,2,.82);color:#ebe4d1;font-family:Inconsolata,Consolas,monospace;overflow:auto}#profiloV .pf-c{position:relative;box-sizing:border-box;width:min(560px,100%);padding:26px 28px 28px;background:#0e0506;border:1px solid rgba(255,60,50,.45);border-radius:6px;box-shadow:0 20px 60px #000}#profiloV .pf h2{font:400 28px/1.1 "Arial Black",Arial,sans-serif;color:#f4ecd8}#profiloV .pf-x{all:unset;position:absolute;top:8px;right:10px;width:38px;height:38px;display:grid;place-items:center;cursor:pointer;font-size:20px;color:#ff6a52}#profiloV .pf-x:focus-visible{outline:1px solid #fff}';
  function stile() { if (document.getElementById('pfCss')) return; var s = document.createElement('style'); s.id = 'pfCss'; s.textContent = CSS; document.head.appendChild(s); }
  function riempi(el, o) {
    stile(); o = o || {}; el.innerHTML = '<div class="pf"><h2>Nome e lingua</h2><p>Valgono in tutto il sito e restano su questo dispositivo.</p><div class="pf-r"><label for="pfNome">come ti chiami</label><input id="pfNome" type="text" maxlength="28" autocomplete="nickname" spellcheck="false" placeholder="il tuo nome"><span class="pf-d" role="status"></span></div>' +
      '<div class="pf-r"><span>lingua del sito</span><div class="pf-l" data-no-lingua><button type="button" data-l="it">italiano</button><button type="button" data-l="en">english</button></div></div><p class="pf-n"></p></div>';
    var i = el.querySelector('input'), d = el.querySelector('.pf-d'), n = el.querySelector('.pf-n'), T = 0; i.value = nome;
    var salva = function () { var v = i.value.trim(); if (v === nome) return; metti(v); d.textContent = v ? 'salvato' : 'tolto'; clearTimeout(T); T = setTimeout(function () { d.textContent = ''; }, 2200); };
    i.addEventListener('change', salva); i.addEventListener('blur', salva); i.addEventListener('input', function () { clearTimeout(T); d.textContent = ''; T = setTimeout(salva, 900); }); i.addEventListener('pf-invio', function () { salva(); i.blur(); });
    var pinta = function () { el.querySelectorAll('[data-l]').forEach(function (b) { b.className = b.getAttribute('data-l') === l ? 'si' : ''; b.setAttribute('aria-pressed', String(b.getAttribute('data-l') === l)); });
      n.innerHTML = l === dipinto ? (l === 'en' ? 'Libri, racconti, canzoni e video restano in italiano: sono nati così.' : '') : 'I cartelli già dipinti cambiano quando ricarichi. <button type="button" data-r>ricarica adesso</button>'; var r = n.querySelector('[data-r]'); if (r) r.addEventListener('click', function () { (o.ricarica || function () { location.reload(); })(); }); };
    el.querySelectorAll('[data-l]').forEach(function (b) { b.addEventListener('click', function () { scegli(b.getAttribute('data-l')).then(pinta); }); }); pinta(); return el;
  }
  var fin = null, primaDi = null;
  function chiudi() { if (!fin) return; fin.remove(); fin = null; if (primaDi && primaDi.focus) try { primaDi.focus({ preventScroll: true }); } catch (e) { } if (chiudi.poi) { var f = chiudi.poi; chiudi.poi = null; f(); } }
  function apri(poi) {
    if (fin) return; primaDi = document.activeElement; chiudi.poi = typeof poi === 'function' ? poi : null; try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { } stile();
    fin = document.createElement('div'); fin.id = 'profiloV'; fin.setAttribute('role', 'dialog'); fin.setAttribute('aria-label', 'nome e lingua'); fin.innerHTML = '<div class="pf-c"><button class="pf-x" type="button" aria-label="chiudi">✕</button><div></div></div>'; (document.fullscreenElement || document.body).appendChild(fin); riempi(fin.querySelector('.pf-c > div'));
    fin.querySelector('.pf-x').addEventListener('click', chiudi); ['pointerdown', 'mousedown', 'mouseup', 'pointerup', 'click', 'touchstart', 'touchend', 'wheel'].forEach(function (e) { fin.addEventListener(e, function (x) { if (x.target === fin && e === 'click') chiudi(); x.stopPropagation(); }, { passive: true }); });
    var b = fin.querySelector('[data-l]'); if (b) b.focus({ preventScroll: true });
  }
  /* mentre scrivi il nome i tasti sono tuoi: questo ascolta prima di tutti (sta in cima alla pagina) */
  ['keydown', 'keyup', 'keypress'].forEach(function (e) { window.addEventListener(e, function (x) {
    var i = x.target, mio = i && i.id === 'pfNome'; if (mio) { x.stopImmediatePropagation(); if (e === 'keydown' && x.key === 'Enter') { x.preventDefault(); i.dispatchEvent(new Event('pf-invio')); } else if (e === 'keydown' && x.key === 'Escape') i.blur(); return; }
    if (fin) { x.stopImmediatePropagation(); if (e === 'keydown' && x.key === 'Escape') { x.preventDefault(); chiudi(); } }
  }, true); });

  /* un bottone con data-profilo, ovunque sia, apre la finestrella */
  window.addEventListener('click', function (e) { var b = e.target && e.target.closest && e.target.closest('[data-profilo]'); if (b && !b.closest('#mrTendina')) { e.preventDefault(); e.stopImmediatePropagation(); apri(); } }, true);

  window.tr = t;
  window.Profilo = { get nome() { return nome; }, get lingua() { return l; }, set nome(v) { metti(v); }, scegli: scegli, dizionario: dizionario, t: t, riempi: riempi, apri: apri, chiudi: chiudi, osserva: osserva, originale: originale, mancano: mancano, get aperto() { return !!fin; } };

  if (l === 'en') {
    caricati = true; aggancia();
    /* prima di tutto il resto della pagina: cosi' anche le scritte dipinte nascono gia' in inglese */
    if (document.readyState === 'loading') document.write(PARTI.map(function (p) { return '<script src="' + new URL('lingue/en-' + p + '.js?v=' + V, base).href + '"><\/script>'; }).join(''));
    guarda(); document.documentElement.lang = 'en'; document.addEventListener('DOMContentLoaded', function () { radici.forEach(ramo); titolo(); });
  }
})();
