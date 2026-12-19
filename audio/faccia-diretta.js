/* =====================================================================================
   LA FACCIA IN DIRETTA: i comandi sotto lo schermo del montatore (si cambiano mentre va in onda).
   FACCIA: spenta / il bimbo clown / Madama Morte · DOVE: a tutto schermo / riquadro · LA MUOVE: canzone, webcam, microfono, niente.
   La faccia 3D (faccia/diretta.js) si carica solo quando ne scegli una.
   ===================================================================================== */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  function leggi() { try { return JSON.parse(localStorage.getItem('faccia-impostazioni') || '{}'); } catch (e) { return {}; } }
  function salva(p) { try { localStorage.setItem('faccia-impostazioni', JSON.stringify(Object.assign(leggi(), p))); } catch (e) { } }
  var F = leggi();
  var css = document.createElement('style');
  css.textContent = '#fd{display:flex;align-items:center;gap:4px;font-size:11px;letter-spacing:.08em;color:#c4211c}#fd select{max-width:130px}#fd .st{color:#999;letter-spacing:0}';
  document.head.appendChild(css);
  var box = document.createElement('span'); box.id = 'fd'; box.title = 'la faccia 3D sopra l\'uscita: si cambia in diretta (va anche sul secondo schermo e nella registrazione)';
  box.innerHTML = 'FACCIA <select class="sc" id="fd-volto"><option value="">spenta</option><option value="bimbo">bimbo clown</option><option value="gotica">Madama Morte</option></select>' +
    '<select class="sc" id="fd-dove"><option value="pieno">tutto schermo</option><option value="riquadro">riquadro</option></select>' +
    '<select class="sc" id="fd-guida"><option value="musica">muove: canzone</option><option value="webcam">muove: webcam</option><option value="microfono">muove: microfono</option><option value="niente">solo respiro</option></select>' +
    '<span class="st" id="fd-st"></span>';
  var dopo = $('formato'); if (dopo && dopo.parentNode) dopo.parentNode.insertBefore(box, dopo); else document.body.appendChild(box);
  $('fd-dove').value = F.dove || 'pieno'; $('fd-guida').value = F.guida || 'musica';

  var D = null, st = $('fd-st');
  async function avvia() {
    if (!D) {
      st.textContent = 'carico…';
      var M = await import(new URL('faccia/diretta.js', location.href).href);
      D = new M.Diretta(); D.vhs(leggi().vhs !== false);
    }
    return D;
  }
  async function volto() {
    var v = $('fd-volto').value;
    if (!v) { window.FacciaDiretta = null; st.textContent = ''; return; }
    salva({ stile: v }); var iv = $('imp-volto'); if (iv) iv.value = v;
    try {
      var d = await avvia(); st.textContent = 'carico la faccia…';
      d.dove = $('fd-dove').value; await d.muovi($('fd-guida').value); await d.metti(v);
      if ($('fd-volto').value !== v) return;
      window.FacciaDiretta = d; st.textContent = '';
    } catch (e) { st.textContent = 'non parte: ' + e.message; }
  }
  $('fd-volto').onchange = volto;
  $('fd-dove').onchange = function () { salva({ dove: this.value }); if (D) D.dove = this.value; };
  $('fd-guida').onchange = async function () {
    var g = this.value; salva({ guida: g }); var ig = $('imp-guida'); if (ig) ig.value = g;
    // la webcam si accende dalle impostazioni (lo stesso morph muove anche la bocca 2D della VOCE)
    if (g === 'webcam' && !(window.MorphFaccia) && $('imp-cam') && !$('imp-cam').classList.contains('on')) { st.textContent = 'accendo la webcam: poi «calibra» nelle impostazioni'; $('imp-cam').click(); }
    if (D) { try { await D.muovi(g); } catch (e) { st.textContent = 'microfono: ' + e.message; } }
  };
  // se nelle impostazioni cambi il filtro VHS, cambia anche qui
  var iv2 = $('imp-vhs'); if (iv2) iv2.addEventListener('change', function () { if (D) D.vhs(this.value === '1'); });
})();
