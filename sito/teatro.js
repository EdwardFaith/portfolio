/* sito/teatro.js — la parte che si muove del TEATRO D'OMBRE MECCANICO (sito classico).
   - il palco fisso ai lati: due cavi con carrucole e contrappesi. Scendendo, le
     ruote girano e il contrappeso di sinistra scende fino a toccare terra in fondo
     alla pagina (quello di destra sale: sono legati allo stesso filo);
   - tutto quello che ha data-spin (gli ingranaggi disegnati da sito/app.jsx) gira
     con lo scroll, di data-spin gradi per ogni pixel;
   - gli omini (.omino dentro una .corsia) camminano avanti e indietro sul bordo;
     se il tasto sotto di loro e' sotto il mouse si fermano e si chinano;
   - il filo a piombo della Bio (.piombo) si allunga mentre la si legge.
   Niente di questo prende clic: e' tutto pointer-events: none (sito/teatro.css).
   Con "riduci movimento" attivo gli omini stanno fermi e niente gira. */
(function () {
    'use strict';
    var riduci = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

    function ingranaggio(r, denti, dente) {
        var s = Math.PI * 2 / denti, d = '';
        for (var i = 0; i < denti; i++) {
            var a = i * s, p = [[r, a], [r + dente, a + s * .12], [r + dente, a + s * .4], [r, a + s * .52]];
            for (var j = 0; j < 4; j++) d += (i || j ? 'L' : 'M') + (Math.cos(p[j][1]) * p[j][0]).toFixed(2) + ' ' + (Math.sin(p[j][1]) * p[j][0]).toFixed(2);
        }
        var v = r + dente + 2, raggi = '';
        for (var k = 0; k < 6; k++) { var b = k / 6 * Math.PI * 2; raggi += '<path class="ingr-raggio" d="M0 0L' + (Math.cos(b) * r * .85).toFixed(1) + ' ' + (Math.sin(b) * r * .85).toFixed(1) + '"/>'; }
        return '<svg viewBox="' + (-v) + ' ' + (-v) + ' ' + (v * 2) + ' ' + (v * 2) + '" aria-hidden="true"><g data-spin="0"><path class="ingr-corpo" d="' + d + 'Z"/><circle class="ingr-anello" r="' + (r * .62) + '"/>' + raggi + '<circle class="ingr-mozzo" r="' + (r * .28) + '"/></g></svg>';
    }

    /* ── il palco fisso ── */
    var palco = document.createElement('div');
    palco.id = 'teatro-palco';
    palco.setAttribute('aria-hidden', 'true');
    function lato(cls, verso) {
        return '<div class="lato ' + cls + '"><div class="cavo"></div><div class="tirante"></div>' +
            '<div class="puleggia calda ingr" style="top:14px" data-v="' + (.4 * verso) + '">' + ingranaggio(12, 8, 2.6) + '</div>' +
            '<div class="puleggia ingr" style="top:' + (verso > 0 ? 42 : 62) + '%" data-v="' + (-.3 * verso) + '">' + ingranaggio(12, 8, 2.6) + '</div>' +
            '<div class="puleggia ingr" style="top:calc(100% - 64px)" data-v="' + (.3 * verso) + '">' + ingranaggio(12, 8, 2.6) + '</div>' +
            '<div class="contrappeso"><i></i></div></div>';
    }
    palco.innerHTML = lato('s', 1) + lato('d', -1);
    var ruote = [
        { w: 520, l: '-210px', t: '12vh', v: .06, r: 60, d: 16 },
        { w: 380, r2: '-150px', t: '58vh', v: -.09, r: 44, d: 12 }
    ].map(function (o) {
        var e = document.createElement('div');
        e.className = 'teatro-ruota';
        e.setAttribute('aria-hidden', 'true');
        e.style.cssText = 'width:' + o.w + 'px;height:' + o.w + 'px;top:' + o.t + ';' + (o.l ? 'left:' + o.l : 'right:' + o.r2);
        e.innerHTML = ingranaggio(o.r, o.d, o.r * .2);
        e.querySelector('g').setAttribute('data-spin', o.v);
        return e;
    });

    var pesi, tiranti, pulegge;
    function monta() {
        document.body.appendChild(palco);
        ruote.forEach(function (e) { document.body.appendChild(e); });
        pesi = palco.querySelectorAll('.contrappeso');
        tiranti = palco.querySelectorAll('.tirante');
        pulegge = [].map.call(palco.querySelectorAll('.puleggia'), function (p) { return { g: p.querySelector('g'), v: +p.dataset.v }; });
        aggiorna(); scroll();
        if (!riduci) requestAnimationFrame(passo);
    }

    /* ── il registro di quello che si muove: React ridisegna, quindi si rilegge ogni tanto ── */
    var giranti = [], omini = [], piombi = [];
    var stato = new WeakMap();
    var vista = new IntersectionObserver(function (es) {
        es.forEach(function (e) { var s = stato.get(e.target); if (s) s.vista = e.isIntersecting; });
    }, { rootMargin: '80px' });
    function aggiorna() {
        giranti = [].slice.call(document.querySelectorAll('#root [data-spin], .teatro-ruota [data-spin]'));
        piombi = [].slice.call(document.querySelectorAll('.piombo'));
        omini = [].slice.call(document.querySelectorAll('.omino')).map(function (el) {
            var corsia = el.parentElement, s = stato.get(corsia);
            if (!s) {
                s = { x: Math.random() * 50, verso: Math.random() < .5 ? 1 : -1, vista: false, largo: corsia.clientWidth };
                stato.set(corsia, s); vista.observe(corsia);
                el.setAttribute('data-verso', s.verso);
                el.style.transform = 'translate3d(' + s.x.toFixed(1) + 'px,0,0)';
            }
            s.largo = corsia.clientWidth;
            return { el: el, s: s, tasto: el.closest('.soglia-tasto'), v: el.classList.contains('lento') ? 12 : (16 + (s.x % 14)) };
        });
        scroll();
    }
    var attesa = 0;
    new MutationObserver(function () { clearTimeout(attesa); attesa = setTimeout(aggiorna, 250); })
        .observe(document.getElementById('root') || document.body, { childList: true, subtree: true });
    addEventListener('resize', function () { clearTimeout(attesa); attesa = setTimeout(aggiorna, 150); });
    /* una sezione che si allarga cambia le misure: si rimisura a fine corsa */
    document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.manovella')) setTimeout(aggiorna, 1100); });

    /* ── lo scroll ── */
    var inCoda = false;
    function scroll() {
        inCoda = false;
        if (!pesi) return;
        var y = scrollY, vh = innerHeight, max = Math.max(1, document.documentElement.scrollHeight - vh);
        var p = Math.min(1, Math.max(0, y / max));
        var alto = 44, basso = vh - (innerWidth >= 1024 ? 34 : 26) - 2;
        var ys = alto + p * (basso - alto), yd = alto + (1 - p) * (basso - alto);
        pesi[0].style.transform = 'translate3d(0,' + ys + 'px,0)';
        pesi[1].style.transform = 'translate3d(0,' + yd + 'px,0)';
        pesi[0].classList.toggle('a-terra', p > .985);
        pesi[1].classList.toggle('a-terra', p < .015);
        tiranti[0].style.transform = 'scaleY(' + (ys - 8) / 100 + ')';
        tiranti[1].style.transform = 'scaleY(' + (yd - 8) / 100 + ')';
        if (riduci) return;
        pulegge.forEach(function (q) { q.g.style.transform = 'rotate(' + (y * q.v).toFixed(1) + 'deg)'; });
        for (var i = 0; i < giranti.length; i++) {
            var k = +giranti[i].getAttribute('data-spin');
            if (k) giranti[i].style.transform = 'rotate(' + (y * k).toFixed(1) + 'deg)';
        }
        for (var j = 0; j < piombi.length; j++) {
            var col = piombi[j].parentElement.getBoundingClientRect();
            var pr = Math.min(1, Math.max(0, (vh - col.top) / (vh + col.height)));
            piombi[j].style.height = (30 + pr * 66) + '%';
        }
    }
    addEventListener('scroll', function () { if (!inCoda) { inCoda = true; requestAnimationFrame(scroll); } }, { passive: true });
    addEventListener('resize', scroll);

    /* ── gli omini che camminano ── */
    var prima = performance.now();
    function passo(ora) {
        var dt = Math.min(.05, (ora - prima) / 1000); prima = ora;
        for (var i = 0; i < omini.length; i++) {
            var o = omini[i], s = o.s;
            if (!s.vista) continue;
            var fermo = o.tasto && o.tasto.matches(':hover, :focus-visible');
            o.el.classList.toggle('china', !!fermo);
            if (fermo) continue;
            var max = Math.max(0, s.largo - 26);
            s.x += s.verso * o.v * dt;
            if (s.x >= max) { s.x = max; s.verso = -1; o.el.setAttribute('data-verso', -1); }
            else if (s.x <= 0) { s.x = 0; s.verso = 1; o.el.setAttribute('data-verso', 1); }
            o.el.style.transform = 'translate3d(' + s.x.toFixed(1) + 'px,0,0)';
        }
        requestAnimationFrame(passo);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', monta); else monta();
    window.Teatro = { aggiorna: aggiorna };
})();
