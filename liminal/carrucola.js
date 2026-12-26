/* ============================================================
   liminal.exe — LA CORDA. Solo sul computer, sul bordo destro.
   Una corda sottile che scende dal soffitto, e un anello annodato con
   dentro una pupilla. Lo prendi e tiri: in giu' si scende, in su si
   risale, e piu' tiri piu' si va. Lo lasci e la corda torna al suo
   posto oscillando. Un clic solo porta alla prossima fermata. Se nessuno la
   tocca, ogni tanto qualcuno, da sotto, le da' uno strattone: e' li'
   per dire che si scende.
   Un tratto solo, nessuna scritta. Si ridisegna soltanto quando si muove.
   Lo usa avvio.js:  LiminalCarrucola.avvia({ L, calmo, prossima })     prossima(): dove porta un clic, in px (o null)
   ============================================================ */
(function () {
  'use strict';
  if (window.LiminalCarrucola) return;
  var LARGO = 132, ORLO = 26, TIRO = 230;   // la tela, quanto sta la corda dal bordo, quanto si puo' tirare (px)
  var CSS = '#liminal .lm-corda{position:fixed;right:0;top:0;bottom:0;width:' + LARGO + 'px;height:100%;z-index:38;pointer-events:none;transition:opacity .5s}' +
    '#liminal .lm-anello{position:fixed;z-index:39;width:56px;height:56px;margin:-28px;padding:0;background:none;border:0;border-radius:50%;cursor:grab;outline:none;touch-action:none;-webkit-tap-highlight-color:transparent;transition:opacity .5s}#liminal .lm-anello.preso{cursor:grabbing}#liminal .lm-anello:focus-visible{box-shadow:0 0 0 1px rgba(255,244,228,.7)}' +
    '#liminal.lm-fuori .lm-corda,#liminal.lm-fuori .lm-anello,#liminal:has(.lm-schermo.grande) .lm-corda,#liminal:has(.lm-schermo.grande) .lm-anello,#liminal:has(.crollo) .lm-corda,#liminal:has(.crollo) .lm-anello{opacity:0;pointer-events:none}' +
    '@media (min-width:0){#liminal.con-corda{scrollbar-width:none}#liminal.con-corda::-webkit-scrollbar{display:none}}';

  function avvia(o) {
    var L = o.L, calmo = o.calmo;
    if (!L || !matchMedia('(hover:hover) and (pointer:fine)').matches) return null;
    if (!document.getElementById('lm-css-corda')) { var st = document.createElement('style'); st.id = 'lm-css-corda'; st.textContent = CSS; document.head.appendChild(st); }
    var cv = document.createElement('canvas'), b = document.createElement('button'), c = cv.getContext('2d'); cv.className = 'lm-corda'; cv.setAttribute('aria-hidden', 'true');
    b.type = 'button'; b.className = 'lm-anello'; b.setAttribute('aria-label', 'tira la corda: in giù si scende, in su si risale'); L.appendChild(cv); L.appendChild(b); L.classList.add('con-corda');
    var W = 0, H = 0, dpr = 1, y0 = 0, vivo = true, gira = false, preso = false, mosso = false, py = 0, px = 0;
    // l'anello: dove sta e quanto va veloce (molla smorzata). f: la pancia della corda
    var A = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 }, f = 0, vf = 0, ultS = L.scrollTop, resto = 0, giro = 0, ult = 0, prossimo = performance.now() + 2600, strappo = 0;
    function misura() { H = innerHeight; W = LARGO; dpr = Math.min(2, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; y0 = H * 0.5; sveglia(); }
    function sveglia() { if (!gira && vivo) { gira = true; ult = performance.now(); requestAnimationFrame(passo); } }

    function passo(ora) {
      if (!vivo) return; if (!L.isConnected || !b.isConnected) { via(); return; }
      var dt = Math.min(0.034, Math.max(0.001, (ora - ult) / 1000)); ult = ora;
      if (preso) { A.x += (A.tx - A.x) * Math.min(1, dt * 22); A.y += (A.ty - A.y) * Math.min(1, dt * 22); A.vx = A.vy = 0; }
      else { A.vy += (-A.y * 150 + strappo * 5200) * dt; A.vy *= Math.exp(-dt * 7.5); A.vx += -A.x * 120 * dt; A.vx *= Math.exp(-dt * 4.2); A.x += A.vx * dt; A.y += A.vy * dt; }
      strappo = strappo > 0 ? Math.max(0, strappo - dt * 5) : 0;
      if (preso && mosso) {   // piu' tiri piu' si va: i primi pixel quasi niente, in fondo due schermate e mezzo al secondo
        var k = Math.max(0, Math.abs(A.y) - 10) / (TIRO - 10), v = (A.y < 0 ? -1 : 1) * Math.pow(k, 1.55) * H * 2.6; resto += v * dt; var n = resto | 0; if (n) { resto -= n; L.scrollTop += n; }
      }
      var s = L.scrollTop, d = s - ultS; ultS = s; if (Math.abs(d) > H * 3) d = 0;   // il salto del giro della storia non conta
      giro += d * 0.004; vf += (-f * 90 + d * 26) * dt * 1; vf *= Math.exp(-dt * 5); f += vf * dt * 6; f = Math.max(-26, Math.min(26, f));
      disegna(ora / 1000);
      if (preso || Math.abs(A.y) + Math.abs(A.x) > 0.15 || Math.abs(A.vy) + Math.abs(A.vx) > 1.5 || Math.abs(f) > 0.1 || Math.abs(vf) > 0.5 || strappo > 0 || d) requestAnimationFrame(passo); else { A.x = A.y = f = 0; disegna(ora / 1000); gira = false; }
    }

    function disegna(t) {
      var x = W - ORLO, X = x + A.x, Y = y0 + A.y, R = 12.5, i;
      b.style.left = (innerWidth - W + X) + 'px'; b.style.top = Y + 'px';
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.lineCap = c.lineJoin = 'round';
      // la corda: due fili appena intrecciati; sopra l'anello e' tesa, sotto pende e si perde
      for (i = 0; i < 2; i++) {
        c.strokeStyle = i ? 'rgba(255,244,228,.34)' : 'rgba(255,244,228,.72)'; c.lineWidth = i ? 0.8 : 1.15; c.beginPath();
        for (var y = -4; y <= Y - R; y += 5) { var u = y / Math.max(1, Y - R), xx = x + A.x * u * u + Math.sin(u * Math.PI) * f + Math.sin(y * 0.16 + giro * 9 + i * Math.PI) * 1.1; y < 0 ? c.moveTo(xx, y) : c.lineTo(xx, y); }
        c.lineTo(X, Y - R + 1); c.stroke();
      }
      var fondo = Math.min(H, Y + 170 + A.y * 0.35), gr = c.createLinearGradient(0, Y, 0, fondo); gr.addColorStop(0, 'rgba(255,244,228,.6)'); gr.addColorStop(1, 'rgba(255,244,228,0)'); c.strokeStyle = gr; c.lineWidth = 1; c.beginPath(); c.moveTo(X, Y + R - 1); c.bezierCurveTo(X - A.vx * 0.02, Y + 60, x - f * 1.6, Y + 110, x - f * 2.2 + Math.sin(giro) * 3, fondo); c.stroke();
      // l'anello, tirato a mano: tre giri di matita che non combaciano mai
      var str = 1 + Math.min(0.32, Math.abs(A.y) / TIRO * 0.32);
      c.save(); c.translate(X, Y); c.rotate(A.x * 0.012 + f * 0.01); c.fillStyle = 'rgba(3,2,2,.72)'; c.beginPath(); c.ellipse(0, 0, R / Math.sqrt(str), R * str, 0, 0, 6.2832); c.fill();
      for (i = 0; i < 3; i++) { c.strokeStyle = 'rgba(255,244,228,' + [0.95, 0.5, 0.32][i] + ')'; c.lineWidth = [1.5, 0.9, 0.7][i]; c.beginPath(); for (var a = 0; a <= 6.5; a += 0.22) { var r = R + Math.sin(a * 2 + i * 2.1) * 0.9 + Math.sin(a * 3 + i * 4) * 0.6 + a * 0.12 * (i ? 1 : -1); c.lineTo(Math.cos(a + i) * r / Math.sqrt(str), Math.sin(a + i) * r * str); } c.stroke(); }
      // la pupilla: guarda dove si va; quando sei sopra si dilata
      var g = Math.max(-1, Math.min(1, A.y / 60 || 0)), rp = sopra || preso ? 5.2 : 3.4; c.fillStyle = '#ff3b2b'; c.beginPath(); c.arc(Math.max(-3, Math.min(3, A.x * 0.1)), (preso || Math.abs(A.y) > 2 ? g : 0.55) * 5 * str, rp, 0, 6.2832); c.fill(); c.restore();
    }

    var sopra = false, giuA = 0;
    b.addEventListener('pointerenter', function () { sopra = true; sveglia(); }); b.addEventListener('pointerleave', function () { sopra = false; sveglia(); });
    b.addEventListener('pointerdown', function (e) { if (e.button) return; e.preventDefault(); e.stopPropagation(); preso = true; mosso = false; giuA = performance.now(); px = e.clientX; py = e.clientY; A.tx = A.ty = 0; resto = 0; b.classList.add('preso'); try { b.setPointerCapture(e.pointerId); } catch (er) { /* niente */ } sveglia(); });
    b.addEventListener('pointermove', function (e) { if (!preso) return; var dx = e.clientX - px, dy = e.clientY - py; if (Math.abs(dy) > 5) mosso = true; A.tx = dx < 0 ? -46 * (1 - Math.exp(dx / 90)) : Math.min(14, dx); A.ty = Math.max(-1, Math.min(1, dy / TIRO)) * TIRO; });
    function lascia() { if (!preso) return; preso = false; b.classList.remove('preso'); prossimo = performance.now() + 24000; if (!mosso && performance.now() - giuA < 500) scendi(); sveglia(); }
    b.addEventListener('pointerup', lascia); b.addEventListener('pointercancel', lascia); b.addEventListener('lostpointercapture', lascia);
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (e.detail === 0) scendi(); });   // Invio, dalla tastiera
    function scendi() { strappo = calmo ? 0 : 1; if (o.prossima) o.prossima(); sveglia(); }
    function scorre() { prossimo = Math.max(prossimo, performance.now() + 14000); sveglia(); }
    L.addEventListener('scroll', scorre, { passive: true }); addEventListener('resize', misura);
    // lo strattone: solo se sei fermo in un punto da un po'
    var tm = setInterval(function () { if (!L.isConnected) { via(); return; } if (calmo || preso || document.hidden || performance.now() < prossimo || L.classList.contains('lm-fuori')) return; prossimo = performance.now() + 6500; strappo = 1; sveglia(); setTimeout(function () { if (!preso) { strappo = 0.8; sveglia(); } }, 330); }, 500);
    function via() { if (!vivo) return; vivo = false; clearInterval(tm); L.removeEventListener('scroll', scorre); removeEventListener('resize', misura); cv.remove(); b.remove(); L.classList.remove('con-corda'); }
    misura(); return { via: via };
  }
  window.LiminalCarrucola = { avvia: avvia };
})();
