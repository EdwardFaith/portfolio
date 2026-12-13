/* sito/teatro.js — la parte che si muove del TEATRO D'OMBRE MECCANICO (sito classico).
   - il palco fisso ai lati: due cavi con carrucole; per contrappeso una gabbia con
     dentro un occhio rosso. Scendendo, le ruote girano e la gabbia di sinistra scende
     fino a toccare terra in fondo alla pagina (quella di destra sale: stesso filo).
     L'occhio guarda dove vai: in su se risali, in giu' se scendi;
   - tutto quello che ha data-spin (gli ingranaggi di sito/app.jsx) gira con lo scroll;
   - le sagome (.omino dentro una .corsia) vivono sui bordi, ognuna col suo passo
     (data-v, in px al secondo; data-fermo chi resta al suo posto). Ogni tanto si
     fermano, si girano e aprono gli occhi. Se ti avvicini col mouse (o il dito)
     si fermano e ti guardano; se resti li' troppo, spariscono e ricompaiono altrove;
   - ogni tanto GUARDANO: per un attimo tutto si ferma, tutte le sagome si girano,
     gli occhi nel muro si aprono, le braccia scendono, e il nastro si strappa
     (html.guardano, come nella disco del museo);
   - il titolo di Memorie del Cosmo ogni tanto si sdoppia (.glitch.scossa);
   - in fondo alla pagina (html.al-fondo) la sagoma con la lanterna si gira;
   - il filo a piombo della Bio (.piombo) si allunga mentre la si legge.
   Niente di questo prende clic (pointer-events: none, in sito/teatro.css).
   Con "riduci movimento" attivo niente cammina, niente gira, niente si strappa. */
(function () {
    'use strict';
    var riduci = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var html = document.documentElement;

    function ingranaggio(r, denti, dente) {
        var s = Math.PI * 2 / denti, d = '';
        for (var i = 0; i < denti; i++) {
            var a = i * s, p = [[r, a], [r + dente, a + s * .12], [r + dente, a + s * .4], [r, a + s * .52]];
            for (var j = 0; j < 4; j++) d += (i || j ? 'L' : 'M') + (Math.cos(p[j][1]) * p[j][0]).toFixed(2) + ' ' + (Math.sin(p[j][1]) * p[j][0]).toFixed(2);
        }
        var v = r + dente + 2, raggi = '';
        for (var k = 0; k < 3; k++) { var b = k / 3 * Math.PI * 2; raggi += '<path class="ingr-raggio" d="M0 0L' + (Math.cos(b) * r * .8).toFixed(1) + ' ' + (Math.sin(b) * r * .8).toFixed(1) + '"/>'; }
        return '<svg viewBox="' + (-v) + ' ' + (-v) + ' ' + (v * 2) + ' ' + (v * 2) + '" aria-hidden="true"><g><path class="ingr-corpo" d="' + d + 'Z"/>' + raggi + '<circle class="ingr-mozzo" r="' + (r * .3) + '"/></g></svg>';
    }
    /* la gabbia: un anello in cima, le sbarre, e dentro l'occhio */
    var GABBIA = '<svg viewBox="0 0 20 40" aria-hidden="true">' +
        '<circle class="sbarre" cx="10" cy="2.5" r="2"/>' +
        '<path class="sbarre" d="M10 4.5V7M3 14Q3 7 10 7Q17 7 17 14V36H3Z M7 7.6V36M13 7.6V36M3 24H17"/>' +
        '<g class="occhio-gabbia"><ellipse class="bulbo" cx="10" cy="21" rx="4.6" ry="3"/><ellipse class="pupilla-gabbia" cx="10" cy="21" rx="1" ry="2.3"/></g>' +
        '<path class="sbarre" d="M2 37H18" stroke-width="2"/></svg>';

    /* ── il palco fisso ── */
    var palco = document.createElement('div');
    palco.id = 'teatro-palco';
    palco.setAttribute('aria-hidden', 'true');
    function lato(cls, verso) {
        return '<div class="lato ' + cls + '"><div class="cavo"></div><div class="tirante"></div>' +
            '<div class="puleggia ingr" style="top:14px" data-v="' + (.4 * verso) + '">' + ingranaggio(12, 8, 2.6) + '</div>' +
            '<div class="puleggia ingr" style="top:' + (verso > 0 ? 42 : 62) + '%" data-v="' + (-.3 * verso) + '">' + ingranaggio(12, 8, 2.6) + '</div>' +
            '<div class="puleggia ingr" style="top:calc(100% - 64px)" data-v="' + (.3 * verso) + '">' + ingranaggio(12, 8, 2.6) + '</div>' +
            '<div class="gabbia">' + GABBIA + '</div></div>';
    }
    palco.innerHTML = lato('s', 1) + lato('d', -1);
    var vignetta = document.createElement('div'); vignetta.id = 'teatro-vignetta'; vignetta.setAttribute('aria-hidden', 'true');
    var strappo = document.createElement('div'); strappo.id = 'teatro-strappo'; strappo.setAttribute('aria-hidden', 'true');

    var gabbie, tiranti, pulegge, pupille;
    function monta() {
        document.body.appendChild(vignetta);
        document.body.appendChild(palco);
        document.body.appendChild(strappo);
        gabbie = palco.querySelectorAll('.gabbia');
        tiranti = palco.querySelectorAll('.tirante');
        pupille = palco.querySelectorAll('.pupilla-gabbia');
        pulegge = [].map.call(palco.querySelectorAll('.puleggia'), function (p) { return { g: p.querySelector('g'), v: +p.dataset.v }; });
        aggiorna(); scroll();
        if (!riduci) { requestAnimationFrame(passo); prossimoSguardo(); setInterval(scossa, 7000); }
    }

    /* ── il registro di quello che si muove: React ridisegna, quindi si rilegge ogni tanto ── */
    var giranti = [], omini = [], piombi = [];
    var stato = new WeakMap();
    var vista = new IntersectionObserver(function (es) {
        es.forEach(function (e) { var s = stato.get(e.target); if (s) s.vista = e.isIntersecting; });
    }, { rootMargin: '80px' });
    function aggiorna() {
        giranti = [].slice.call(document.querySelectorAll('#root [data-spin]'));
        piombi = [].slice.call(document.querySelectorAll('.piombo'));
        omini = [].slice.call(document.querySelectorAll('.omino')).map(function (el) {
            var corsia = el.parentElement, s = stato.get(el);
            if (!s) {
                s = { x: -1, verso: Math.random() < .5 ? 1 : -1, vista: false, largo: 0, w: 26, sosta: 0, guardato: 0, via: 0 };
                stato.set(el, s); vista.observe(el);
                el.setAttribute('data-verso', s.verso);
            }
            s.largo = corsia.clientWidth; s.w = el.offsetWidth || 26;
            var fermo = el.hasAttribute('data-fermo'), max = Math.max(0, s.largo - s.w);
            /* il primo posto: chi sta fermo al suo, gli altri dove capita */
            if (s.x < 0 && s.largo > 0) { s.x = fermo ? (+el.getAttribute('data-pos') || .5) * max : Math.random() * max; }
            if (s.x > max) s.x = max;
            if (s.x >= 0) el.style.transform = 'translate3d(' + s.x.toFixed(1) + 'px,0,0)';
            var v = +el.getAttribute('data-v') || 0;
            return { el: el, s: s, tasto: el.closest('.soglia-tasto'), fermo: fermo, v: v * (.85 + Math.random() * .3), inquieto: el.classList.contains('inquieto') };
        });
        scroll();
    }
    var attesa = 0;
    new MutationObserver(function () { clearTimeout(attesa); attesa = setTimeout(aggiorna, 250); })
        .observe(document.getElementById('root') || document.body, { childList: true, subtree: true });
    addEventListener('resize', function () { clearTimeout(attesa); attesa = setTimeout(aggiorna, 150); });
    /* una sezione che si allarga cambia le misure: si rimisura a fine corsa */
    document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.manovella')) setTimeout(aggiorna, 1300); });

    /* dov'e' il puntatore (mouse o dito): le sagome vicine si fermano a guardarlo */
    var px = -9999, py = -9999;
    addEventListener('pointermove', function (e) { px = e.clientX; py = e.clientY; }, { passive: true });
    addEventListener('pointerdown', function (e) { px = e.clientX; py = e.clientY; }, { passive: true });
    document.addEventListener('pointerleave', function () { px = py = -9999; });

    /* ── lo scroll ── */
    var inCoda = false, ultimoY = scrollY, sguardoY = 0;
    function scroll() {
        inCoda = false;
        if (!gabbie) return;
        var y = scrollY, vh = innerHeight, max = Math.max(1, html.scrollHeight - vh);
        var p = Math.min(1, Math.max(0, y / max));
        var alto = 44, basso = vh - (innerWidth >= 1024 ? 46 : 34) - 2;
        var ys = alto + p * (basso - alto), yd = alto + (1 - p) * (basso - alto);
        gabbie[0].style.transform = 'translate3d(0,' + ys + 'px,0)';
        gabbie[1].style.transform = 'translate3d(0,' + yd + 'px,0)';
        gabbie[0].classList.toggle('a-terra', p > .985);
        gabbie[1].classList.toggle('a-terra', p < .015);
        tiranti[0].style.transform = 'scaleY(' + (ys - 6) / 100 + ')';
        tiranti[1].style.transform = 'scaleY(' + (yd - 6) / 100 + ')';
        html.classList.toggle('al-fondo', p > .97);
        /* l'occhio nella gabbia guarda dove vai */
        sguardoY = Math.max(-1, Math.min(1, (y - ultimoY) / 30)); ultimoY = y;
        for (var q = 0; q < pupille.length; q++) pupille[q].style.transform = 'translateY(' + (sguardoY * 1.3).toFixed(2) + 'px)';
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
    /* l'occhio torna dritto quando smetti di scorrere */
    setInterval(function () { if (pupille && Math.abs(sguardoY) > .01 && scrollY === ultimoY) { sguardoY = 0; for (var q = 0; q < pupille.length; q++) pupille[q].style.transform = ''; } }, 400);

    /* ── le sagome che camminano ── */
    var prima = performance.now();
    function passo(ora) {
        var dt = Math.min(.05, (ora - prima) / 1000); prima = ora;
        var tutti = html.classList.contains('guardano');
        for (var i = 0; i < omini.length; i++) {
            var o = omini[i], s = o.s;
            if (!s.vista) continue;
            if (s.via > 0) {   /* sparita: ricompare altrove, dopo un po' */
                s.via -= dt;
                if (s.via <= 0) { s.x = Math.random() * Math.max(0, s.largo - s.w); o.el.style.transform = 'translate3d(' + s.x.toFixed(1) + 'px,0,0)'; o.el.classList.remove('via'); s.guardato = 0; }
                continue;
            }
            var r = o.el.getBoundingClientRect();
            var vicino = Math.abs(px - (r.left + r.width / 2)) < 110 && Math.abs(py - (r.top + r.height / 2)) < 110;
            var sopra = o.tasto && o.tasto.matches(':hover, :focus-visible');
            if (vicino || sopra) s.guardato += dt; else s.guardato = Math.max(0, s.guardato - dt);
            /* la sosta: ogni tanto si ferma da sola, si gira, apre gli occhi */
            if (s.sosta > 0) s.sosta -= dt;
            else if (Math.random() < dt * (o.inquieto ? .14 : .06)) s.sosta = 1.4 + Math.random() * 2.2;
            var guarda = tutti || vicino || sopra || s.sosta > 0;
            o.el.classList.toggle('guarda', guarda);
            /* guardata troppo a lungo, se ne va */
            if (s.guardato > 2.6 || (o.inquieto && s.sosta > 0 && s.sosta < .05 && Math.random() < .5)) { o.el.classList.add('via'); s.via = 1.5 + Math.random() * 2.5; s.sosta = 0; continue; }
            if (guarda || o.fermo) continue;
            var max = Math.max(0, s.largo - s.w);
            s.x += s.verso * o.v * dt;
            if (s.x >= max) { s.x = max; s.verso = -1; o.el.setAttribute('data-verso', -1); }
            else if (s.x <= 0) { s.x = 0; s.verso = 1; o.el.setAttribute('data-verso', 1); }
            o.el.style.transform = 'translate3d(' + s.x.toFixed(1) + 'px,0,0)';
        }
        requestAnimationFrame(passo);
    }

    /* ── GUARDANO: ogni tanto, per un attimo, tutto si ferma e ti guarda ── */
    function prossimoSguardo() { setTimeout(guardano, 26000 + Math.random() * 30000); }
    function guardano() {
        if (document.hidden) return prossimoSguardo();
        html.classList.add('guardano');
        strappo.classList.remove('attivo'); void strappo.offsetWidth; strappo.classList.add('attivo');
        setTimeout(function () {
            strappo.classList.remove('attivo'); void strappo.offsetWidth; strappo.classList.add('attivo');
            html.classList.remove('guardano');
            prossimoSguardo();
        }, 1900);
    }
    /* il titolo che si sdoppia per un attimo */
    function scossa() {
        document.querySelectorAll('.glitch').forEach(function (g) {
            var r = g.getBoundingClientRect();
            if (r.bottom < 0 || r.top > innerHeight) return;
            g.classList.add('scossa');
            setTimeout(function () { g.classList.remove('scossa'); }, 260 + Math.random() * 200);
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', monta); else monta();
    window.Teatro = { aggiorna: aggiorna, guardano: guardano };
})();
