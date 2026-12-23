/* ============================================================
   LA TRADUZIONE IN TEMPO REALE — per i sottotitoli.
   Quello che viene trascritto (la voce, la canzone, il video) si
   traduce mentre scorre, nella lingua scelta.
     1 · il traduttore del browser (Chrome: lavora sul computer, subito,
         senza internet, una volta scaricata la lingua)
     2 · se non c'e': un servizio di traduzione in rete
   Le frasi gia' tradotte restano in memoria (non si ritraducono).
   Le parziali (mentre parli) si traducono solo l'ultima: quelle vecchie
   arrivate tardi si buttano.
   ============================================================ */
(function () {
  'use strict';
  // le lingue: [codice breve, codice per il riconoscimento della voce, nome]
  var LINGUE = [
    ['it', 'it-IT', 'italiano'], ['en', 'en-US', 'english'], ['es', 'es-ES', 'español'], ['fr', 'fr-FR', 'français'],
    ['de', 'de-DE', 'deutsch'], ['pt', 'pt-BR', 'português'], ['ro', 'ro-RO', 'română'], ['nl', 'nl-NL', 'nederlands'],
    ['pl', 'pl-PL', 'polski'], ['ru', 'ru-RU', 'русский'], ['uk', 'uk-UA', 'українська'], ['ar', 'ar-SA', 'العربية'],
    ['tr', 'tr-TR', 'türkçe'], ['zh', 'zh-CN', '中文'], ['ja', 'ja-JP', '日本語'], ['ko', 'ko-KR', '한국어'], ['hi', 'hi-IN', 'हिन्दी']
  ];
  var cache = {}, traduttori = {}, rete = false, domanda = null;
  function chiedi(t) { return window.chiediConferma ? chiediConferma(t) : Promise.resolve(confirm(t)); }   // al telefono, se e' lui che comanda (telefono.js)
  function breve(l) { return String(l || 'it').slice(0, 2).toLowerCase(); }

  // 1 · il traduttore del browser: si usa solo se e' gia' pronto (la lingua scaricata). Se va scaricata, lo
  //     scaricamento parte dietro (dopo un clic: prepara) e intanto si traduce in rete. Niente attese lunghe.
  var pronti = {}, inCorso = {};
  function entro(p, ms) { return Promise.race([p, new Promise(function (ok) { setTimeout(function () { ok(null); }, ms); })]); }
  function delBrowser(da, a) {
    var k = da + '>' + a, T = self.Translator;
    if (pronti[k]) return Promise.resolve(pronti[k]);
    if (!T || !T.create || inCorso[k]) return Promise.resolve(null);
    return entro(Promise.resolve(T.availability ? T.availability({ sourceLanguage: da, targetLanguage: a }) : 'unavailable').catch(function () { return 'unavailable'; }), 1200).then(function (st) {
      if (st !== 'available') return null;
      return crea(k, da, a, 1500);
    });
  }
  function crea(k, da, a, ms) {
    var T = self.Translator; if (!T) return Promise.resolve(null);
    if (!inCorso[k]) inCorso[k] = T.create({ sourceLanguage: da, targetLanguage: a }).then(function (t) { pronti[k] = t; delete inCorso[k]; return t; }).catch(function () { delete inCorso[k]; return null; });
    return ms ? entro(inCorso[k], ms) : inCorso[k];
  }
  // 2 · in rete
  function prendi(u) { var ac = window.AbortController ? new AbortController() : null; if (ac) setTimeout(function () { ac.abort(); }, 5000); return fetch(u, ac ? { signal: ac.signal } : undefined); }
  function inRete(t, da, a) {
    var u = 'https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=' + da + '&tl=' + a + '&q=' + encodeURIComponent(t);
    return prendi(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) {
      return (j && j[0] || []).map(function (x) { return x && x[0] || ''; }).join('');
    }).catch(function () {
      var u2 = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(t.slice(0, 480)) + '&langpair=' + da + '|' + a;
      return prendi(u2).then(function (r) { return r.json(); }).then(function (j) { var x = j && j.responseData && j.responseData.translatedText; if (!x || /MYMEMORY WARNING/i.test(x)) throw new Error('quota'); return x; });
    });
  }
  function testo(t, da, a) {
    t = String(t || '').trim(); da = breve(da); a = breve(a);
    if (!t || da === a) return Promise.resolve(t);
    var k = da + '>' + a + ':' + t;
    if (cache[k] != null) return Promise.resolve(cache[k]);
    return delBrowser(da, a).then(function (tr) {
      if (tr) return tr.translate(t);
      if (!rete) {
        if (rete === null) throw new Error('traduzione online disattivata');
        domanda = domanda || chiedi('Traduzione locale non disponibile. Inviare i testi da tradurre a Google Translate e, in caso di errore, a MyMemory per questa pagina? Evita informazioni personali. Annulla per restare offline.').then(function (si) { rete = si || null; domanda = null; });
        return domanda.then(function () { if (!rete) throw new Error('traduzione online disattivata'); return inRete(t, da, a); });
      }
      return inRete(t, da, a);
    }).then(function (x) { cache[k] = x; return x; });
  }
  // la traduzione "che segue": di tante richieste arriva solo l'ultima
  function Seguace() { this.n = 0; }
  Seguace.prototype.traduci = function (t, da, a, fatto) {
    var n = ++this.n, me = this;
    testo(t, da, a).then(function (x) { if (n === me.n) fatto(x, null); }).catch(function (e) { if (n === me.n) fatto(null, e); });
  };
  // prepara il traduttore del browser (il primo uso puo' scaricare la lingua: va fatto dopo un clic)
  function prepara(da, a) {
    da = breve(da); a = breve(a); if (da === a || !self.Translator) return;
    var k = da + '>' + a; if (pronti[k]) return;
    Promise.resolve(Translator.availability ? Translator.availability({ sourceLanguage: da, targetLanguage: a }) : 'unavailable').then(function (st) { if (st !== 'unavailable') crea(k, da, a, 0); }).catch(function () { });
  }
  window.Traduci = {
    LINGUE: LINGUE, testo: testo, Seguace: Seguace, prepara: prepara, breve: breve,
    voce: function (l) { var x = LINGUE.filter(function (q) { return q[0] === breve(l) || q[1] === l; })[0]; return x ? x[1] : l; },
    nome: function (l) { var x = LINGUE.filter(function (q) { return q[0] === breve(l); })[0]; return x ? x[2] : l; },
    delBrowser: function () { return Object.keys(pronti).length > 0; }
  };
})();
