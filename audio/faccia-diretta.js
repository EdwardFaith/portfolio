/* =====================================================================================
   LA BOCCA O LA FACCIA: sotto lo schermo del montatore scegli cosa c'e' sullo schermo al posto della bocca
   di Radio KaOsS: la bocca 2D o Charles, la faccia 3D (faccia/diretta.js, si carica solo se la scegli).
   Si cambia in diretta. La muove solo la webcam (tasto ◉ webcam).
   ===================================================================================== */
// il filtro VHS: true = bianco e nero col rosso, 'c' = a colori, 'nessuno' = pulito (il vecchio false era la versione a colori)
function modoVhs(v) { return v === 'nessuno' ? false : v === false || v === 'c' ? 'c' : true; }
(function () {
  var $ = function (id) { return document.getElementById(id); };
  function leggi() { try { return JSON.parse(localStorage.getItem('faccia-impostazioni') || '{}'); } catch (e) { return {}; } }
  function salva(p) { try { localStorage.setItem('faccia-impostazioni', JSON.stringify(Object.assign(leggi(), p))); } catch (e) { } }
  var css = document.createElement('style');
  css.textContent = '#fd{display:flex;align-items:center;gap:6px;font-size:11px;letter-spacing:.08em;color:#c4211c}#fd .st{color:#999;letter-spacing:0;font-size:11px}' +
    '#fd button{padding:3px 8px}#fd button.on{background:#c4211c;color:#fff;border-color:#c4211c}';
  document.head.appendChild(css);
  var box = document.createElement('span'); box.id = 'fd'; box.title = 'cosa c\'e\' sullo schermo al posto della bocca di Radio KaOsS (si cambia in diretta)';
  box.innerHTML = 'SULLO SCHERMO <button class="bt" data-v="">bocca</button><button class="bt" data-v="charles">Charles</button>' +
    '<button class="bt" id="fd-cam" title="la webcam muove la faccia (e la bocca 2D): tutto resta nel browser">◉ webcam</button><span class="st" id="fd-st"></span>';
  var dopo = $('formato'); if (dopo && dopo.parentNode) dopo.parentNode.insertBefore(box, dopo); else document.body.appendChild(box);
  var st = $('fd-st'), D = null, scelta = '';
  function bottoni() { box.querySelectorAll('[data-v]').forEach(function (b) { b.classList.toggle('on', b.dataset.v === scelta); }); }
  async function metti(v) {
    scelta = v; bottoni(); salva({ schermo: v });
    if (!v) { window.FacciaDiretta = null; st.textContent = ''; return; }
    var iv = $('imp-volto'); if (iv) iv.value = v; salva({ stile: v });
    try {
      st.textContent = 'carico la faccia…';
      if (!D) { var M = await import(new URL('faccia/diretta.js?v=14', location.href).href); D = new M.Diretta(); D.vhs(modoVhs(leggi().vhs)); }
      await D.metti(v);
      if (scelta !== v) return;
      window.FacciaDiretta = D; st.textContent = '';
    } catch (e) { st.textContent = 'non parte: ' + e.message; }
  }
  box.querySelectorAll('[data-v]').forEach(function (b) { b.onclick = function () { metti(b.dataset.v); }; });
  // la webcam: la stessa delle impostazioni (muove la faccia 3D e la bocca 2D)
  $('fd-cam').onclick = function () { var ic = $('imp-cam'); if (ic) ic.click(); };
  setInterval(function () {
    var ic = $('imp-cam'), on = !!(ic && ic.classList.contains('on')); $('fd-cam').classList.toggle('on', on);
    $('fd-cam').textContent = on ? '■ webcam' : '◉ webcam';
    if (D && window.FacciaDiretta && !/carico|non parte/.test(window.Profilo ? Profilo.originale(st) : st.textContent)) st.textContent = D.chi ? 'la muove la webcam' : 'accendi la webcam per muoverla';
  }, 500);
  var iv2 = $('imp-vhs'); if (iv2) iv2.addEventListener('change', function () { if (D) D.vhs({ '1': true, c: 'c', '0': false }[this.value]); });
  var prima = leggi().schermo; if (prima) prima = 'charles'; bottoni(); if (prima) metti(prima);   // i nomi vecchi (bimbo, gotica): ora c'e' solo Charles
})();
