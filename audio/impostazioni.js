/* =====================================================================================
   LE IMPOSTAZIONI: un riquadro solo, da sistemare prima di iniziare.
   - DA SCARICARE: il volto 3D, la sala e l'orchestra 3D, le visual in simboli (restano nel browser).
   - IL MICROFONO IN USCITA: quello che entra dal microfono scelto esce dall'uscita scelta (per gli eventi).
   - LA FACCIA: quale volto, il filtro VHS, chi la muove.
   Tutto si ricorda nel browser (localStorage). Nessun suono o fotogramma esce dalla macchina.
   ===================================================================================== */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  function leggi(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function salva(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function mb(b) { return (b / 1048576).toFixed(1).replace('.', ',') + ' MB'; }

  /* ---------------- il riquadro ---------------- */
  var css = document.createElement('style');
  css.textContent = '#imp-fondo{position:fixed;inset:0;background:rgba(0,0,0,.75);z-index:9999;display:none;align-items:center;justify-content:center}' +
    '#imp-fondo.su{display:flex}#imp{background:#0d0b0b;border:1px solid #5a1010;color:#ddd;font:13px/1.45 monospace;width:min(620px,94vw);max-height:90vh;overflow:auto;padding:16px 18px}' +
    '#imp h3{color:#e03030;font-size:12px;letter-spacing:.12em;margin:16px 0 6px}#imp .r{display:grid;grid-template-columns:150px 1fr;gap:6px 10px;align-items:center;margin:4px 0}' +
    '#imp select,#imp input[type=range]{width:100%}#imp .st{color:#999;font-size:12px}#imp .bar{height:3px;background:#222;margin:4px 0}#imp .bar i{display:block;height:100%;width:0;background:#c22}' +
    '#imp .chiudi{float:right}#imp small{color:#888}';
  document.head.appendChild(css);
  var fondo = document.createElement('div'); fondo.id = 'imp-fondo';
  fondo.innerHTML = '<div id="imp"><button class="bt chiudi" id="imp-x">chiudi ✕</button><b>⚙ IMPOSTAZIONI</b><br><small>tutto resta nel browser: nessun suono e nessun fotogramma escono dalla macchina.</small>' +
    '<h3>DA SCARICARE</h3>' +
    '<div class="r"><span>IL VOLTO 3D</span><span><button class="bt forte" id="imp-faccia">⬇ scarica</button> <button class="bt" id="imp-faccia-via">svuota</button></span></div>' +
    '<div class="st" id="imp-faccia-st">…</div><div class="bar"><i id="imp-faccia-bar"></i></div>' +
    '<div class="r"><span>LA SALA E L\'ORCHESTRA 3D</span><span><button class="bt forte" id="imp-sala">⬇ scarica</button></span></div>' +
    '<div class="st" id="imp-sala-st">…</div>' +
    '<div class="r"><span>LE VISUAL IN SIMBOLI</span><span><button class="bt forte" id="imp-vis">⬇ scarica</button></span></div>' +
    '<div class="st" id="imp-vis-st">…</div>' +
    '<div class="r"><span></span><span><button class="bt forte" id="imp-tutto">⬇ scarica tutto</button></span></div>' +
    '<h3>IL MICROFONO IN USCITA (PER GLI EVENTI)</h3>' +
    '<div class="r"><span>ENTRATA</span><select id="imp-in"></select></div>' +
    '<div class="r"><span>USCITA</span><select id="imp-out"></select></div>' +
    '<div class="r"><span>VOLUME</span><input type="range" id="imp-vol" min="0" max="200" value="100"></div>' +
    '<div class="r"><span></span><span><button class="bt forte" id="imp-mic">● manda il microfono all\'uscita</button></span></div>' +
    '<div class="st" id="imp-mic-st">spento</div>' +
    '<small>Se le uscite non hanno nome, premi prima il tasto: il browser chiede il permesso del microfono e poi le mostra. Usa le cuffie: microfono e casse insieme fischiano.</small>' +
    '<h3>LA FACCIA</h3>' +
    '<div class="r"><span>IL VOLTO</span><select id="imp-volto"><option value="bimbo">il bimbo clown</option><option value="gotica">Madama Morte</option></select></div>' +
    '<div class="r"><span>FILTRO VHS</span><select id="imp-vhs"><option value="1">acceso (bianco e nero, resta il rosso)</option><option value="0">spento</option></select></div>' +
    '<div class="r"><span>CHI LA MUOVE</span><select id="imp-guida"><option value="musica">la musica (la canzone)</option><option value="webcam">la webcam</option><option value="microfono">il microfono</option><option value="niente">niente (solo la vita: respiro, ciglia)</option></select></div>' +
    '<div class="r"><span>LA WEBCAM</span><span><button class="bt forte" id="imp-cam">▶ muovi le facce con la webcam</button> <button class="bt" id="imp-cal">calibra</button></span></div>' +
    '<div class="st" id="imp-cam-st">spenta · muove la faccia 3D e la bocca 2D della VOCE</div>' +
    '<div class="r"><span>PROVA</span><span><a class="bt" href="prova-faccia.html" target="_blank">apri la faccia di prova ↗</a></span></div>' +
    '</div>';
  document.body.appendChild(fondo);
  $('imp-x').onclick = function () { fondo.classList.remove('su'); };
  fondo.addEventListener('click', function (e) { if (e.target === fondo) fondo.classList.remove('su'); });
  // il tasto IMPOSTAZIONI in alto, accanto a «secondo schermo»
  var tasto = document.createElement('button'); tasto.className = 'bt'; tasto.id = 'imp-apri'; tasto.title = 'impostazioni: scarica i 3D, microfono in uscita, la faccia'; tasto.textContent = '⚙ impostazioni';
  tasto.onclick = function () { fondo.classList.add('su'); dispositivi(); statoFaccia(); };
  var vicino = $('b-uscita') || $('pieno'); if (vicino && vicino.parentNode) vicino.parentNode.insertBefore(tasto, vicino); else { tasto.style.cssText = 'position:fixed;right:10px;top:10px;z-index:9998'; document.body.appendChild(tasto); }
  window.Impostazioni = { apri: tasto.onclick };

  /* ---------------- IL VOLTO 3D: i file della faccia nel Cache Storage ---------------- */
  var CACHE = 'faccia-3d-v1', FILE = [
    'faccia/faccia.js', 'faccia/voce.js',
    'faccia/modelli/bimbo_scan.glb', 'faccia/modelli/bimbo_forme.bin', 'faccia/modelli/bimbo_viso.json',
    'faccia/modelli/gotica_scan.glb', 'faccia/modelli/gotica_forme.bin', 'faccia/modelli/gotica_viso.json',
    'lib/mediapipe/vision_bundle.mjs', 'lib/mediapipe/wasm/vision_wasm_internal.js', 'lib/mediapipe/wasm/vision_wasm_internal.wasm', 'lib/mediapipe/face_landmarker.task',
    'lib/three/build/three.module.js', 'lib/three/addons/loaders/GLTFLoader.js', 'lib/three/addons/utils/BufferGeometryUtils.js'];
  var assoluto = function (u) { return new URL(u, location.href).href; };
  function statoFaccia() {
    if (!window.caches) { $('imp-faccia-st').textContent = 'questo browser non tiene file: si scarica quando serve'; return; }
    caches.open(CACHE).then(function (c) { return Promise.all(FILE.map(function (u) { return c.match(assoluto(u)); })); }).then(function (rs) {
      var si = rs.filter(Boolean).length;
      $('imp-faccia-st').innerHTML = si === FILE.length ? '✓ nel browser (il bimbo clown, Madama Morte, la webcam)' : si ? si + ' file su ' + FILE.length + ', <b>da finire</b>' : 'non scaricato · circa 60 MB';
      $('imp-faccia').disabled = si === FILE.length; $('imp-faccia').textContent = si === FILE.length ? '✓ scaricato' : '⬇ scarica';
      $('imp-faccia-bar').style.width = (100 * si / FILE.length) + '%';
    });
  }
  $('imp-faccia').onclick = async function () {
    var b = this; b.disabled = true;
    try {
      var c = await caches.open(CACHE), fatto = 0, byte = 0;
      for (var i = 0; i < FILE.length; i++) {
        var u = assoluto(FILE[i]); if (await c.match(u)) { fatto++; continue; }
        var r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw new Error(FILE[i] + ': ' + r.status);
        var ab = await r.arrayBuffer(); byte += ab.byteLength;
        await c.put(u, new Response(ab, { headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream' } }));
        fatto++; $('imp-faccia-bar').style.width = (100 * fatto / FILE.length) + '%'; $('imp-faccia-st').textContent = 'scarico… ' + fatto + '/' + FILE.length + ' · ' + mb(byte);
      }
      statoFaccia();
    } catch (e) { $('imp-faccia-st').textContent = 'non si scarica: ' + e.message; b.disabled = false; }
  };
  $('imp-faccia-via').onclick = function () { if (confirm('Togliere dal browser il volto 3D?')) caches['delete'](CACHE).then(statoFaccia); };

  /* ---------------- la sala e l'orchestra 3D, le visual: gli stessi tasti di DA SCARICARE ---------------- */
  function specchio(idTasto, idStato, mio, mioSt) {
    var t = $(idTasto), s = $(idStato);
    if (!t) { $(mioSt).textContent = 'non c\'e\' in questa pagina'; $(mio).disabled = true; return; }
    $(mio).onclick = function () { if (!t.disabled) t.click(); };
    setInterval(function () { $(mioSt).innerHTML = s ? s.innerHTML : ''; $(mio).disabled = t.disabled; $(mio).textContent = t.textContent; }, 700);
  }
  specchio('s3-scarica', 's3-stato', 'imp-sala', 'imp-sala-st');
  specchio('vs-scarica', 'vs-stato', 'imp-vis', 'imp-vis-st');
  $('imp-tutto').onclick = function () { ['imp-faccia', 'imp-sala', 'imp-vis'].forEach(function (id) { var t = $(id); if (t && !t.disabled) t.click(); }); };

  /* ---------------- IL MICROFONO IN USCITA ---------------- */
  var mic = { ctx: null, flusso: null, el: null, gain: null };
  var sIn = $('imp-in'), sOut = $('imp-out'), vol = $('imp-vol');
  vol.value = Math.round(leggi('imp-mic-vol', 1) * 100);
  function dispositivi() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
    navigator.mediaDevices.enumerateDevices().then(function (ds) {
      [[sIn, 'audioinput', 'imp-mic-in', 'entrata'], [sOut, 'audiooutput', 'imp-mic-out', 'uscita']].forEach(function (x) {
        var sel = x[0], v = sel.value || leggi(x[2], '');
        sel.innerHTML = '<option value="">' + x[3] + ' predefinita</option>';
        ds.filter(function (d) { return d.kind === x[1] && d.deviceId && d.deviceId !== 'default'; }).forEach(function (d, i) {
          var o = document.createElement('option'); o.value = d.deviceId; o.textContent = d.label || (x[3] + ' ' + (i + 1)); sel.appendChild(o);
        });
        sel.value = Array.prototype.some.call(sel.options, function (o) { return o.value === v; }) ? v : '';
      });
      if (!ds.some(function (d) { return d.kind === 'audiooutput'; })) $('imp-mic-st').textContent = 'questo browser non lascia scegliere l\'uscita (serve Chrome o Edge): esce da quella predefinita';
    })['catch'](function () { });
  }
  if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange', dispositivi);
  async function accendi() {
    spegni();
    var dev = sIn.value;
    mic.flusso = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: dev ? { exact: dev } : undefined, echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    mic.ctx = new AudioContext({ latencyHint: 'interactive' });
    var src = mic.ctx.createMediaStreamSource(mic.flusso); mic.gain = mic.ctx.createGain(); mic.gain.gain.value = vol.value / 100; src.connect(mic.gain);
    var out = sOut.value;
    if (mic.ctx.setSinkId) {   // la strada corta (Chrome 110+): il contesto audio esce direttamente dall'uscita scelta
      if (out) await mic.ctx.setSinkId(out);
      mic.gain.connect(mic.ctx.destination);
    } else {   // se no: un <audio> con setSinkId
      var dest = mic.ctx.createMediaStreamDestination(); mic.gain.connect(dest);
      mic.el = new Audio(); mic.el.srcObject = dest.stream;
      if (out && mic.el.setSinkId) await mic.el.setSinkId(out);
      await mic.el.play();
    }
    window.Impostazioni.micUscita = mic;   // per agganciare gli effetti voce, se serve
    $('imp-mic').textContent = '■ ferma'; $('imp-mic').classList.add('on');
    $('imp-mic-st').textContent = 'acceso: ' + (sIn.selectedOptions[0] || {}).textContent + ' → ' + (sOut.selectedOptions[0] || {}).textContent + ' · ritardo ~' + Math.round(((mic.ctx.baseLatency || 0) + (mic.ctx.outputLatency || 0)) * 1000) + ' ms';
    dispositivi();
  }
  function spegni() {
    if (mic.flusso) mic.flusso.getTracks().forEach(function (t) { t.stop(); });
    if (mic.el) { mic.el.pause(); mic.el.srcObject = null; }
    if (mic.ctx) mic.ctx.close();
    mic.flusso = mic.ctx = mic.el = mic.gain = null;
    $('imp-mic').textContent = '● manda il microfono all\'uscita'; $('imp-mic').classList.remove('on'); $('imp-mic-st').textContent = 'spento';
  }
  $('imp-mic').onclick = function () { if (mic.ctx) spegni(); else accendi()['catch'](function (e) { spegni(); $('imp-mic-st').textContent = 'non parte: ' + e.message; }); };
  sIn.onchange = function () { salva('imp-mic-in', sIn.value); if (mic.ctx) accendi(); };
  sOut.onchange = function () { salva('imp-mic-out', sOut.value); if (mic.ctx) accendi(); };
  vol.oninput = function () { salva('imp-mic-vol', vol.value / 100); if (mic.gain) mic.gain.gain.value = vol.value / 100; };

  /* ---------------- LA FACCIA ---------------- */
  var F = leggi('faccia-impostazioni', {});
  $('imp-volto').value = F.stile || 'gotica'; $('imp-vhs').value = F.vhs === false ? '0' : '1'; $('imp-guida').value = F.guida || 'musica';
  ['imp-volto', 'imp-vhs', 'imp-guida'].forEach(function (id) {
    $(id).onchange = function () { salva('faccia-impostazioni', { stile: $('imp-volto').value, vhs: $('imp-vhs').value === '1', guida: $('imp-guida').value }); };
  });
  /* ---------------- LA WEBCAM: il morph facciale per tutte le facce (la 3D e la bocca 2D della voce) ----------------
     window.MorphFaccia = { pesi: {52 blendshape}, visemi: {}, testa, t }: chi disegna una faccia lo legge */
  var cam = null, giro = 0;
  $('imp-cam').onclick = async function () {
    var b = this;
    if (cam) { cancelAnimationFrame(giro); cam.spegni(); cam = null; window.MorphFaccia = null; b.textContent = '▶ muovi le facce con la webcam'; b.classList.remove('on'); $('imp-cam-st').textContent = 'spenta'; return; }
    b.disabled = true; $('imp-cam-st').textContent = 'accendo la webcam e il riconoscimento della faccia…';
    try {
      var V = await import(new URL('faccia/voce.js', location.href).href);
      cam = new V.Webcam(new URL('./', location.href).href); await cam.accendi();
      (function leggi2() { var r = cam && cam.leggi(performance.now()); if (r) window.MorphFaccia = { pesi: r.pesi, visemi: r.visemi, testa: r.testa, t: performance.now() }; giro = requestAnimationFrame(leggi2); })();
      b.textContent = '■ ferma la webcam'; b.classList.add('on'); $('imp-cam-st').textContent = 'accesa: guarda la camera e premi «calibra» con la faccia ferma e neutra';
    } catch (e) { cam = null; $('imp-cam-st').textContent = 'non parte: ' + e.message; }
    b.disabled = false;
  };
  $('imp-cal').onclick = function () { if (cam) { cam.calibra(); cam.calibraTesta(); $('imp-cam-st').textContent = 'calibrata'; } };
  if (F.guida === 'webcam') $('imp-cam-st').textContent = 'spenta · scelta «la webcam»: premi il tasto per accenderla';

  /* ---------------- la bocca 2D della VOCE (RadioKaoSs/volto.js) segue il morph facciale ----------------
     volto.js chiede window.__voltoParla() -> {o: apertura, k: sorriso}; se c'e' il morph (fresco) vince lui */
  function daMorph(m) {
    var p = m.pesi || {}, v = m.visemi || {}, w = function (n) { return p[n] || 0; };
    var APRE = { aa: 0.9, O: 0.7, E: 0.55, I: 0.35, U: 0.4, CH: 0.3, SS: 0.2, DD: 0.3, kk: 0.35, nn: 0.25, RR: 0.3, TH: 0.25, FF: 0.12, PP: 0, sil: 0 }, vis = 0;
    for (var k in v) vis = Math.max(vis, (APRE[k.replace('viseme_', '')] || 0.2) * v[k]);
    var o = Math.min(1, Math.max(0.03, w('jawOpen') * 2.2 + w('mouthFunnel') * 0.6 + w('mouthLowerDownLeft') * 0.3 + w('mouthLowerDownRight') * 0.3 + vis * 1.5 - w('mouthClose') * 0.4));
    var kk = 1.1 + 1.1 * (w('mouthSmileLeft') + w('mouthSmileRight')) / 2 - 0.5 * (w('mouthFrownLeft') + w('mouthFrownRight')) / 2 - 0.35 * w('mouthPucker');
    return { o: o, k: kk };
  }
  function aggancia() {
    if (window.__voltoParla && window.__voltoParla.__morph) return;
    var prima = window.__voltoParla;
    var nuova = function () { var m = window.MorphFaccia; if (m && performance.now() - m.t < 400) return daMorph(m); return typeof prima === 'function' ? prima() : null; };
    nuova.__morph = true; window.__voltoParla = nuova;
  }
  aggancia(); setInterval(aggancia, 1000);   // se il montatore la ridefinisce, si riaggancia
  window.Impostazioni.daMorph = daMorph;
  statoFaccia();
})();
