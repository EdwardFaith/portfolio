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
   - sui cavi del palco salgono e scendono i ragni; ogni tanto, su una soglia, arrivano
     due carri armati e si sparano (le sagome li' vicino si fermano a guardare);
   - a volte, quando due sagome si incrociano, una si mangia l'altra (vedi CHI MANGIA CHI);
   - tocchi una cosa e il nastro s'inceppa: la cosa si sdoppia rossa e blu per un attimo,
     e una riga di tracking passa dove hai toccato. Ogni tanto una banda lenta scorre
     su tutto lo schermo, come una cassetta vecchia.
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
    var traccia = document.createElement('div'); traccia.id = 'teatro-traccia'; traccia.setAttribute('aria-hidden', 'true');
    var rullo = document.createElement('div'); rullo.id = 'teatro-rullo'; rullo.setAttribute('aria-hidden', 'true');

    /* il ragno visto dall'alto (lo stesso di sito/app.jsx) */
    var RAGNO = '<svg class="ragno-su" viewBox="-12 -12 24 24" aria-hidden="true">' +
        '<g class="zampe za"><path d="M-1.6 -2.2L-6 -6.4L-7.6 -10.4M-2 .8L-7.4 2.6L-10 6.4M2 -.8L7.4 -3L10.6 -4.6M1.6 2.2L5.6 6.4L7 10.8"/></g>' +
        '<g class="zampe zb"><path d="M1.6 -2.2L6 -6.4L7.6 -10.4M2 .8L7.4 2.6L10 6.4M-2 -.8L-7.4 -3L-10.6 -4.6M-1.6 2.2L-5.6 6.4L-7 10.8"/></g>' +
        '<ellipse cx="0" cy="-1.6" rx="2.4" ry="2.7"/><ellipse cx="0" cy="4.6" rx="3.7" ry="4.8"/>' +
        '<path class="clessidra" d="M-1 3.4H1L0 4.8L1 6.2H-1L0 4.8Z"/>' +
        '<g class="occhi sempre"><ellipse cx="-.9" cy="-3.2" rx=".55" ry=".34"/><ellipse cx=".9" cy="-3.2" rx=".55" ry=".34"/></g></svg>';
    /* il carro armato: nero, i cingoli, la torretta, e nella botola una testa con gli occhi rossi */
    var CARRO = '<svg viewBox="0 0 60 30" aria-hidden="true">' +
        '<path d="M5 21.6Q2.4 25.6 6.4 28.4H43.6Q47.6 25.6 45 21.6Z"/>' +
        '<g class="ruote"><circle cx="10" cy="25" r="2.3"/><circle cx="17.5" cy="25.6" r="2.3"/><circle cx="25" cy="25.6" r="2.3"/><circle cx="32.5" cy="25.6" r="2.3"/><circle cx="40" cy="25" r="2.3"/></g>' +
        '<path d="M6.4 21.6L9.6 15.2H40.4L46 21.6Z"/><path d="M16 15.2L19 9.2H32.4L35.4 15.2Z"/>' +
        '<path class="canna" d="M32 11.6H56.4" stroke-width="2.2"/><path d="M20.6 9.2L17.2 .6" stroke-width=".5" fill="none"/>' +
        '<ellipse cx="26" cy="7.4" rx="1.7" ry="2.2"/><g class="occhi-carro"><circle cx="25.4" cy="7" r=".42"/><circle cx="26.7" cy="7" r=".42"/></g>' +
        '<path class="vampa" d="M57 11.6L62 8.2L60.6 11.1L66 11.6L60.6 12.2L62 15.2Z"/></svg>';

    var gabbie, tiranti, pulegge, pupille, ragni = [];
    function monta() {
        document.body.appendChild(vignetta);
        document.body.appendChild(palco);
        document.body.appendChild(strappo);
        document.body.appendChild(traccia);
        document.body.appendChild(rullo);
        /* un ragno per cavo (due a destra, sul computer grande) */
        [].forEach.call(palco.querySelectorAll('.lato'), function (l, i) {
            var n = innerWidth >= 1024 && i === 1 ? 2 : 1;
            for (var k = 0; k < n; k++) {
                var el = document.createElement('div'); el.className = 'ragno-cavo'; el.innerHTML = RAGNO; l.appendChild(el);
                ragni.push({ el: el, y: 120 + Math.random() * (innerHeight - 240), meta: 0, v: 40, pausa: 1 + Math.random() * 4 });
            }
        });
        gabbie = palco.querySelectorAll('.gabbia');
        tiranti = palco.querySelectorAll('.tirante');
        pupille = palco.querySelectorAll('.pupilla-gabbia');
        pulegge = [].map.call(palco.querySelectorAll('.puleggia'), function (p) { return { g: p.querySelector('g'), v: +p.dataset.v }; });
        aggiorna(); scroll();
        ragni.forEach(function (r) { r.el.style.transform = 'translate3d(0,' + r.y.toFixed(1) + 'px,0)'; });
        if (!riduci) {
            requestAnimationFrame(passo); prossimoSguardo(); setInterval(scossa, 7000);
            setTimeout(battaglia, 14000 + Math.random() * 9000);
            prossimoRullo();
        }
    }

    /* ── il registro di quello che si muove: React ridisegna, quindi si rilegge ogni tanto ── */
    var giranti = [], omini = [], piombi = [];
    var stato = new WeakMap();
    var vista = new IntersectionObserver(function (es) {
        es.forEach(function (e) { var s = stato.get(e.target); if (s) s.vista = e.isIntersecting; });
    }, { rootMargin: '80px' });
    /* ── LA DISCESA (da liminal.exe): quando una sezione arriva, il filo di codice scende e la
       marionetta cala; i titoli che arrivano da sotto scendono al loro posto ── */
    var visti = new WeakSet();
    var arrivo = 'IntersectionObserver' in window && !riduci ? new IntersectionObserver(function (es) {
        es.forEach(function (e) {
            var el = e.target;
            if (el.classList.contains('discesa')) {
                if (!e.isIntersecting || el.classList.contains('scendi') || document.hidden) return;
                el.classList.add('scendi');
                setTimeout(function () { el.classList.remove('scendi'); }, 17400);
                return;
            }
            if (e.isIntersecting || e.boundingClientRect.bottom < 0) {
                arrivo.unobserve(el); el.classList.remove('da-scendere');
                if (e.isIntersecting) el.classList.add('scende');
            }
        });
    }, { rootMargin: '0px 0px -12% 0px' }) : null;
    function discese() {
        if (!arrivo) return;
        document.documentElement.classList.add('discese');
        [].forEach.call(document.querySelectorAll('#root .discesa'), function (el) { if (!visti.has(el)) { visti.add(el); arrivo.observe(el); } });
        /* solo i titoli ancora sotto lo schermo: quelli che vedi gia' restano dove sono */
        [].forEach.call(document.querySelectorAll('#root section:not(#home) h2'), function (el) {
            if (visti.has(el)) return; visti.add(el);
            if (el.getBoundingClientRect().top < innerHeight) return;
            el.classList.add('da-scendere'); arrivo.observe(el);
        });
    }
    /* ── GLI INTERMEZZI: le scene di liminal.exe fra le sezioni (liminal/storia.js, lo stesso motore).
       Il motore disegna su una tela fissa, grande come lo schermo, solo dove passa un intermezzo:
       lo script si scarica quando il primo intermezzo e' vicino, non prima ── */
    var storia = null, storiaInArrivo = false, attesaStoria = null;
    function intermezzi() {
        if (storia || storiaInArrivo) return;
        var tutti = document.querySelectorAll('#root .intermezzo');
        if (!tutti.length) return;
        if (!attesaStoria && 'IntersectionObserver' in window) {
            attesaStoria = new IntersectionObserver(function (es) {
                if (!es.some(function (e) { return e.isIntersecting; })) return;
                attesaStoria.disconnect(); quandoLibero(caricaStoria);
            }, { rootMargin: '120% 0px' });
            [].forEach.call(tutti, function (el) { attesaStoria.observe(el); });
        } else if (!attesaStoria) caricaStoria();
    }
    /* la prima scena sta subito sotto la home: il motore si scarica solo a pagina caricata e col
       browser libero, cosi' l'apertura resta leggera */
    function quandoLibero(f) {
        function poi() { if ('requestIdleCallback' in window) requestIdleCallback(f, { timeout: 1500 }); else setTimeout(f, 300); }
        if (document.readyState === 'complete') poi(); else addEventListener('load', poi, { once: true });
    }
    function caricaStoria() {
        if (storiaInArrivo) return; storiaInArrivo = true;
        var sc = document.createElement('script'); sc.src = 'liminal/storia.js?v=42';
        sc.onload = function () {
            if (!window.LiminalStoria) return;
            var sala = document.getElementById('storia-sala');
            if (!sala) {
                sala = document.createElement('div'); sala.id = 'storia-sala'; sala.setAttribute('aria-hidden', 'true');
                /* il velo: nero, sopra la scena e sotto la pagina. Negli intermezzi si apre, nelle sezioni si richiude
                   (la classe .pagina dice al motore di mettere le sue tele sotto di lui) */
                var velo = document.createElement('div'); velo.className = 'pagina velo'; sala.appendChild(velo);
                document.body.appendChild(sala);
            }
            /* sul computer buono, sessanta volte al secondo; sul telefono trenta, ma morbide. Fuori dagli intermezzi, lenta */
            var forte = matchMedia('(pointer:fine)').matches && innerWidth >= 900 && (navigator.hardwareConcurrency || 4) >= 6 && !(window.Peso && Peso.leggero);
            var lista = document.querySelectorAll('#root .intermezzo');
            /* sul telefono: niente bagliore sfocato, risoluzione 1, caratteri un poco piu' grandi: meno lavoro, stessa scena */
            var tel = matchMedia('(pointer:coarse)').matches || innerWidth < 768;
            storia = LiminalStoria.avvia({ L: sala, sezioni: lista, guasto: function () { return .14; },
                calmo: riduci, fisso: true, continuo: true, passo: forte ? 16 : tel ? 40 : 33, passoQuieto: forte ? 33 : tel ? 80 : 50, passoFermo: forte ? 60 : 120, levigato: tel ? 0.34 : 0.5,
                luce: !tel && !(window.Peso && Peso.leggero), dprMax: tel ? 1 : 1.5, fs: tel ? 7 : 0,
                giri: function () { return Math.min(giri, 4); } });
            sala.classList.add('accesa');
            /* il velo segue lo scorrimento: piu' un intermezzo copre lo schermo, piu' la scena si vede */
            var inCoda = false, ultimoVelo = '';
            function velatura() {
                inCoda = false;
                var H = innerHeight, c = 0, g = misure(), y = scrollY;
                for (var i = 0; i < g.length; i++) {
                    var top = g[i].t - y, dentro = Math.min(H, top + g[i].h) - Math.max(0, top);
                    if (dentro > 0) c = Math.max(c, dentro / H);
                }
                c = c * c * (3 - 2 * c);
                var v = (0.62 * (1 - c)).toFixed(2);
                if (v !== ultimoVelo) { ultimoVelo = v; sala.style.setProperty('--velo', v); }
            }
            addEventListener('scroll', function () { if (!inCoda) { inCoda = true; requestAnimationFrame(velatura); } }, { passive: true });
            addEventListener('resize', velatura);
            velatura();
        };
        document.head.appendChild(sc);
    }
    /* ── IL NASTRO SI RIAVVOLGE: finita la coda (l'ultima scena), si torna in cima al sito.
       Un attimo di nero col segnale del videoregistratore, ◀◀, e si ricomincia dalla home.
       A ogni giro le scene si mangiano un po' di piu', come in liminal.exe ── */
    var giri = 0, riavvolgendo = false, nastro = null;
    /* le misure degli intermezzi (e della fine del nastro), prese di rado: a ogni scorrimento costerebbero
       un ricalcolo di tutta la pagina */
    var geoInt = null, geoFine = null;
    function misure() {
        if (!geoInt) {
            var y = scrollY;
            geoInt = [].map.call(document.querySelectorAll('#root .intermezzo'), function (el) { var r = el.getBoundingClientRect(); return { t: r.top + y, h: r.height }; });
            var f = document.querySelector('#root .fine-nastro');
            geoFine = f ? f.getBoundingClientRect().top + y : null;
        }
        return geoInt;
    }
    function scordaMisure() { geoInt = null; }
    if ('ResizeObserver' in window) new ResizeObserver(scordaMisure).observe(document.body);
    addEventListener('resize', scordaMisure);
    setInterval(scordaMisure, 4000);
    function riavvolgi() {
        if (riavvolgendo) return;
        riavvolgendo = true; giri++;
        if (!nastro) {
            nastro = document.createElement('div'); nastro.id = 'riavvolgi'; nastro.setAttribute('aria-hidden', 'true');
            nastro.innerHTML = '<span class="osd">&#9664;&#9664; rew</span><span class="giro"></span><i></i><i></i><i></i>';
            document.body.appendChild(nastro);
        }
        nastro.querySelector('.giro').textContent = 'giro ' + (giri < 10 ? '0' : '') + giri;
        void nastro.offsetWidth; nastro.classList.add('va');
        setTimeout(function () {
            /* si ferma la spinta del dito (sul telefono lo scorrimento continua per inerzia e si mangerebbe il salto) */
            var h = document.documentElement, sb = h.style.scrollBehavior, ov = h.style.overflow;
            h.style.overflow = 'hidden'; h.style.scrollBehavior = 'auto'; window.scrollTo(0, 0);
            requestAnimationFrame(function () { h.style.overflow = ov; window.scrollTo(0, 0); h.style.scrollBehavior = sb; });
        }, riduci ? 200 : 900);
        setTimeout(function () { nastro.classList.remove('va'); }, riduci ? 400 : 1350);
        setTimeout(function () { riavvolgendo = false; }, 2400);
    }
    var fondoInCoda = false;
    function fondo() {
        fondoInCoda = false;
        if (riavvolgendo) return;
        misure();
        if (geoFine != null && geoFine - scrollY < innerHeight * 0.12) riavvolgi();
    }
    addEventListener('scroll', function () { if (!fondoInCoda) { fondoInCoda = true; requestAnimationFrame(fondo); } }, { passive: true });

    /* le sezioni lontane dallo schermo si fermano: le loro animazioni (sagome, occhi, pendoli, neve) non
       girano a vuoto, e il telefono non rifa' i conti di cose che non vedi */
    var sonno = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
        es.forEach(function (e) { e.target.classList.toggle('fuori-vista', !e.isIntersecting); });
    }, { rootMargin: '60% 0px' }) : null, addormentate = new WeakSet();
    function dormono() {
        if (!sonno) return;
        [].forEach.call(document.querySelectorAll('#root section, #root footer, #root header'), function (el) {
            if (addormentate.has(el)) return; addormentate.add(el); sonno.observe(el);
        });
    }
    function aggiorna() {
        dormono();
        discese();
        intermezzi();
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
            return { el: el, s: s, tasto: el.closest('.soglia-tasto'), fermo: fermo, v: v * (.85 + Math.random() * .3), inquieto: el.classList.contains('inquieto'),
                corsia: corsia, bocca: !!el.querySelector('.fauce'), boccone: !el.classList.contains('t-mangia') };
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
            if (!s.vista || s.preda) continue;
            if (s.pasto) { if (!tutti) pasto(o, dt); continue; }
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
            if (s.pieno > 0) { s.pieno -= dt; if (s.pieno <= 0) o.el.classList.remove('pieno'); }
            s.x += s.verso * o.v * (s.pieno > 0 ? .45 : 1) * dt;
            if (s.x >= max) { s.x = max; s.verso = -1; o.el.setAttribute('data-verso', -1); }
            else if (s.x <= 0) { s.x = 0; s.verso = 1; o.el.setAttribute('data-verso', 1); }
            o.el.style.transform = 'translate3d(' + s.x.toFixed(1) + 'px,0,0)';
        }
        if (!tutti) incontri(dt, ora);
        /* i ragni sui cavi: un tratto, una sosta; a volte uno scatto */
        if (!tutti) for (var q = 0; q < ragni.length; q++) {
            var g = ragni[q];
            if (g.pausa > 0) { g.pausa -= dt; continue; }
            if (!g.meta) {
                g.meta = 70 + Math.random() * Math.max(60, innerHeight - 170);
                g.v = Math.random() < .25 ? 150 + Math.random() * 90 : 26 + Math.random() * 40;
                g.el.classList.add('va');
                g.el.querySelector('svg').style.transform = g.meta < g.y ? '' : 'rotate(180deg)';
            }
            var d = g.meta - g.y, step = g.v * dt;
            if (Math.abs(d) <= step) {
                g.y = g.meta; g.meta = 0; g.el.classList.remove('va');
                g.pausa = Math.random() < .3 ? .3 + Math.random() : 2 + Math.random() * 7;
            } else g.y += d > 0 ? step : -step;
            g.el.style.transform = 'translate3d(0,' + g.y.toFixed(1) + 'px,0)';
        }
        requestAnimationFrame(passo);
    }

    /* ── CHI MANGIA CHI: quando due si incrociano sullo stesso bordo, a volte uno si
       mangia l'altro. Si ferma, si gira, la testa si allarga e la bocca nascosta si
       apre; l'altro si dimena, viene tirato su, rimpicciolisce e sparisce dentro.
       Poi chi ha mangiato riparte lento, con la pancia piena. Chi e' stato mangiato
       dopo un po' ricompare da un'altra parte, come se niente fosse ── */
    var ultimoPasto = 0;
    function libero(o) { var s = o.s; return s.vista && !s.via && !s.preda && !s.pasto && !o.el.classList.contains('via'); }
    function incontri(dt, ora) {
        if (ora - ultimoPasto < 3500) return;
        for (var i = 0; i < omini.length; i++) {
            var a = omini[i];
            if (!a.bocca || !libero(a) || a.el.classList.contains('guarda') && a.s.guardato > 0) continue;
            for (var j = 0; j < omini.length; j++) {
                var b = omini[j];
                if (b === a || b.corsia !== a.corsia || !b.boccone || !libero(b) || (a.fermo && b.fermo)) continue;
                var ca = a.s.x + a.s.w / 2, cb = b.s.x + b.s.w / 2;
                if (Math.abs(ca - cb) > (a.s.w + b.s.w) * .32) continue;
                /* si sono incrociati: a volte, non sempre */
                if (Math.random() < dt * .6) { comincia(a, b); ultimoPasto = ora; return; }
            }
        }
    }
    function comincia(a, b) {
        var verso = (b.s.x + b.s.w / 2) >= (a.s.x + a.s.w / 2) ? 1 : -1;
        a.s.verso = verso; a.el.setAttribute('data-verso', verso);
        a.el.classList.remove('guarda'); b.el.classList.remove('guarda');
        a.s.pasto = { t: 0, b: b, x0: b.s.x, hx: 0, hy: 0, giu: false };
        b.s.preda = true; b.s.sosta = 0;
    }
    function pasto(a, dt) {
        var p = a.s.pasto, b = p.b, t = (p.t += dt);
        if (t > .15) b.el.classList.add('preso');
        if (t > .35 && !a.el.classList.contains('divora')) {
            a.el.classList.add('divora');
            /* dov'e' la bocca, rispetto al bordo */
            var c = a.corsia.getBoundingClientRect(), te = a.el.querySelector('.testa').getBoundingClientRect();
            p.hx = te.left + te.width / 2 - c.left; p.hy = c.bottom - (te.top + te.height * .62);
        }
        if (t > .5 && !p.giu) {
            var k = Math.min(1, (t - .5) / 1.35); k = k * k * (3 - 2 * k);
            var x = p.x0 + (p.hx - b.s.w / 2 - p.x0) * k;
            var su = k * Math.max(0, p.hy - 22), sc = 1 - .9 * k, gira = -a.s.verso * 70 * k;
            b.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + (-su).toFixed(1) + 'px,0) rotate(' + gira.toFixed(1) + 'deg) scale(' + sc.toFixed(3) + ')';
            if (k >= 1) {   /* dentro */
                p.giu = true;
                b.el.classList.remove('preso'); b.el.classList.add('via');
                b.s.preda = false; b.s.via = 8 + Math.random() * 10; b.s.guardato = 0;
            }
        }
        if (t > 2.35) {
            a.el.classList.remove('divora'); a.el.classList.add('pieno');
            a.s.pieno = 9; a.s.pasto = null; a.s.sosta = .9;
        }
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
    /* ── I CARRI ARMATI: ogni tanto, su una soglia che si vede, due carri si sparano ── */
    function battaglia(subito) {
        var dopo = function () { if (subito !== true) setTimeout(battaglia, 38000 + Math.random() * 34000); };
        if (document.hidden || html.classList.contains('guardano')) return dopo();
        var corsie = [].filter.call(document.querySelectorAll('.soglia .corsia'), function (c) {
            var r = c.getBoundingClientRect();
            return r.width > 280 && r.bottom > 110 && r.bottom < innerHeight - 30 && !c.querySelector('.battaglia');
        });
        if (!corsie.length) { if (subito !== true) setTimeout(battaglia, 5000); return; }
        var c = corsie[Math.floor(Math.random() * corsie.length)];
        var b = document.createElement('span'); b.className = 'battaglia'; b.setAttribute('aria-hidden', 'true');
        b.innerHTML = '<span class="carro s">' + CARRO + '</span><span class="carro d">' + CARRO + '</span>' +
            '<span class="rotta"><i class="c1"></i><i class="c2"></i><i class="c3"></i></span>' +
            '<span class="scoppio e1"></span><span class="scoppio e2"></span><span class="fumo f1"></span><span class="fumo f2"></span><span class="fumo f3"></span>';
        c.appendChild(b);
        /* chi e' su quella soglia si ferma a guardare la guerra */
        omini.forEach(function (o) { if (o.el.parentElement === c) o.s.sosta = 11; });
        setTimeout(function () { b.remove(); }, 12300);
        dopo();
    }

    /* ── IL TOCCO: la cosa toccata s'inceppa, e la riga di tracking passa li' ── */
    var TOCCABILI = 'a, button, img, video, h1, h2, h3, h4, p, li, label, blockquote, .aspect-video, .aspect-square';
    document.addEventListener('pointerdown', function (e) {
        if (riduci) return;
        var t = e.target && e.target.closest ? e.target.closest(TOCCABILI) : null;
        if (t && !t.closest('#teatro-palco')) {
            var r = t.getBoundingClientRect();
            if (r.width * r.height < innerWidth * innerHeight * .6) {
                t.classList.remove('tocco'); void t.offsetWidth; t.classList.add('tocco');
                clearTimeout(t._tocco); t._tocco = setTimeout(function () { t.classList.remove('tocco'); }, 480);
            }
        }
        traccia.style.top = (e.clientY - 27) + 'px';
        traccia.classList.remove('via'); void traccia.offsetWidth; traccia.classList.add('via');
    }, { capture: true, passive: true });
    /* la banda lenta, ogni tanto */
    function prossimoRullo() {
        setTimeout(function () {
            if (!document.hidden) { rullo.classList.remove('passa'); void rullo.offsetWidth; rullo.classList.add('passa'); }
            prossimoRullo();
        }, 17000 + Math.random() * 22000);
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
    window.Teatro = { aggiorna: aggiorna, guardano: guardano, battaglia: function () { battaglia(true); },
        /* per provarlo: fa mangiare la prima coppia che trova sullo stesso bordo */
        mangia: function (ta, tb) {
            for (var i = 0; i < omini.length; i++) for (var j = 0; j < omini.length; j++) {
                var a = omini[i], b = omini[j];
                if (a === b || !a.bocca || !b.boccone || a.corsia !== b.corsia || !libero(a) || !libero(b)) continue;
                if ((ta && !a.el.classList.contains('t-' + ta)) || (tb && !b.el.classList.contains('t-' + tb))) continue;
                b.s.x = Math.min(a.s.x + a.s.w * .7, Math.max(0, b.s.largo - b.s.w));
                comincia(a, b); return true;
            }
            return false;
        } };
})();
