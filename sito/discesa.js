/* sito/discesa.js — la DISCESA, come in liminal.exe. A sinistra, per tutta l'altezza,
   un cavo scende dal soffitto; appeso al cavo c'e' il sigillo, che scende con te mentre
   scorri. Accanto, piccola, la profondita' («-120 m») e il nome della stanza in cui sei.
   Ogni sezione e' un piano piu' giu'. Non si tocca: e' il filo che lega tutto. */
(function () {
  'use strict';
  var NOMI = { home: 'superficie', lavori: 'i lavori', intro: 'ingresso', kaoss: 'radio kaoss', cosmo: 'memorie del cosmo', 'visual-ai': 'visual & ai', interattivo: 'codice', illustrations: 'illustrazioni', materials: 'materiali', portfolio: 'zona larga', bio: 'chi sono', contact: 'contatti' };
  var st = document.createElement('style');
  st.textContent =
    '#discesa{position:fixed;left:0;top:0;bottom:0;width:30px;z-index:40;pointer-events:none}' +
    '#discesa .cavo{position:absolute;left:14px;top:0;width:1px;background:linear-gradient(rgba(200,30,24,.15),rgba(200,30,24,.55))}' +
    '#discesa .resto{position:absolute;left:14px;bottom:0;width:1px;background:repeating-linear-gradient(to bottom,rgba(200,30,24,.22) 0 3px,transparent 3px 9px)}' +
    '#discesa .peso{position:absolute;left:4px;width:22px;color:rgba(205,30,24,.85);filter:drop-shadow(0 0 6px rgba(200,20,15,.6));transform-origin:50% -40px;animation:discesaOscilla 3.6s ease-in-out infinite}' +
    '#discesa .peso svg{display:block;width:100%;height:auto}' +
    '#discesa .prof{position:absolute;left:30px;white-space:nowrap;font:400 9px Consolas,"Lucida Console",monospace;letter-spacing:.24em;text-transform:uppercase;color:rgba(214,205,196,.42);transform:translateY(-50%)}' +
    '#discesa .prof b{display:block;font-weight:400;color:rgba(214,40,30,.75)}' +
    '@keyframes discesaOscilla{0%,100%{rotate:-4deg}50%{rotate:4deg}}' +
    '@media (max-width:767px){#discesa{width:16px}#discesa .cavo,#discesa .resto{left:7px}#discesa .peso{left:0;width:15px}#discesa .prof{display:none}}';
  document.head.appendChild(st);
  var d = document.createElement('div'); d.id = 'discesa'; d.setAttribute('aria-hidden', 'true');
  d.innerHTML = '<i class="cavo"></i><i class="resto"></i><span class="peso"></span><span class="prof"><b></b><span></span></span>';
  var cavo, resto, peso, prof, mt, nome;
  function aggiorna() {
    var max = Math.max(1, document.documentElement.scrollHeight - innerHeight), p = Math.min(1, Math.max(0, scrollY / max));
    var y = 60 + p * (innerHeight - 140);
    cavo.style.height = y + 'px'; resto.style.top = (y + 26) + 'px'; peso.style.top = y + 'px'; prof.style.top = (y + 12) + 'px';
    mt.textContent = '-' + Math.round(p * 666) + ' m';
    var qui = 'superficie', ss = document.querySelectorAll('section[id], footer[id]');
    for (var i = 0; i < ss.length; i++) if (ss[i].getBoundingClientRect().top < innerHeight * 0.45) qui = NOMI[ss[i].id] || qui;
    nome.textContent = qui;
  }
  function parti() {
    document.body.appendChild(d);
    cavo = d.querySelector('.cavo'); resto = d.querySelector('.resto'); peso = d.querySelector('.peso'); prof = d.querySelector('.prof'); mt = prof.querySelector('b'); nome = prof.querySelector('span');
    peso.innerHTML = window.Sigillo ? window.Sigillo.svg() : '';
    addEventListener('scroll', function () { requestAnimationFrame(aggiorna); }, { passive: true });
    addEventListener('resize', aggiorna); aggiorna(); setTimeout(aggiorna, 1500);
  }
  if (document.body) parti(); else document.addEventListener('DOMContentLoaded', parti);
})();
