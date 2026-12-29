/* =========================================================
   IL TUTORIAL DEL SITO 3D — minimo, una zona alla volta.
   La prima volta che si entra in un posto (la sala, il corridoio, la metro,
   la hall, i giochi, fuori...) compaiono due o tre cartelli:
   cosa si fa qui e con quali tasti (o tocchi). Un tocco (o un tasto) e si
   va avanti; dopo l'ultimo il gioco parte. «salta» li toglie tutti.
   Mentre i cartelli sono aperti il gioco e' fermo (ctx.pausa).
   Visto una volta, non torna (localStorage 'kaoss/tutorial').
   window.Tutorial3D.zona(z, touch, ctx)
   ========================================================= */
(function () {
  'use strict';
  var SALVA = 'kaoss/tutorial-2';   // -2: i cartelli nuovi (con la cosa indicata) si rivedono anche da chi aveva visto i primi
  var visti = {};
  try { visti = JSON.parse(localStorage.getItem(SALVA) || '{}'); } catch (e) { }
  var salva = function () { try { localStorage.setItem(SALVA, JSON.stringify(visti)); } catch (e) { } };

  /* [titolo, computer, telefono]: frasi corte. I tasti fra [ ] diventano tasti disegnati */
  /* [titolo, computer, telefono, dove]: frasi corte. I tasti fra [ ] diventano tasti disegnati.
     «dove» (facoltativo) e' la cosa vera sullo schermo da indicare: un selettore CSS, o 'testo:ARMA'
     (l'elemento visibile con quella scritta). Il cartello la illumina e la cerchia: si vede dove sta. */
  var PASSI = {
    sala: [['radio kaoss', 'al bancone c\'è chi trasmette · la porta in fondo torna in piazza', 'al bancone c\'è chi trasmette · la porta in fondo torna in piazza']],
    live: [['la stanza del live', 'qui suona la radio · la porta alle spalle torna in sala', 'qui suona la radio · la porta alle spalle torna in sala']],
    corridoio: [
      ['muoviti', '[W][A][S][D] cammini · il mouse guarda · [Shift] corri', ['la levetta in basso a sinistra: cammini, in fondo corri · trascina a destra, ovunque: ti guardi intorno', 'la levetta in basso a sinistra: cammini, in fondo corri · muovi il telefono: ti guardi intorno'], '#levetta'],
      ['usa le cose', 'guarda una cosa da vicino: compare il suo nome · premi [F] (o clic)', 'avvicinati e tocca la cosa: porte, schermi, manifesti'],
      ['la piazza', 'ogni porta numerata è una stanza del sito (la II è Radio KaOsS) · i manifesti portano nel resto: cliccali e sei dentro', 'ogni porta numerata è una stanza del sito (la II è Radio KaOsS) · i manifesti portano nel resto: toccali e sei dentro'],
      ['la metro', 'alle tue spalle le scale LIMINAL scendono alla metro · la mappa lì accanto porta dritto a una fermata', 'alle tue spalle le scale LIMINAL scendono alla metro · la mappa lì accanto porta dritto a una fermata'],
      ['il menu', '[Esc] ferma tutto: comandi, «vai a…» per saltare in una stanza, esci per tornare a liminal.exe', 'questo tasto ferma tutto: comandi, «vai a…» per saltare in una stanza, esci per tornare a liminal.exe', '#menuBtn']
    ],
    metro: [
      ['il treno', 'scegli la fermata sulla mappa grande · quando arriva, entra dalla porta', 'tocca la fermata sulla mappa grande · quando arriva, entra dalla porta'],
      ['il biglietto', 'non serve: si sale anche senza. la macchinetta vicino alle scale te ne dà uno per ricordo', 'non serve: si sale anche senza. la macchinetta vicino alle scale te ne dà uno per ricordo']
    ],
    cinema: [['il cinema', 'i video di Visual & AI · avvicinati allo schermo e [F]', 'i video di Visual & AI · avvicinati e tocca lo schermo']],
    cucina: [['la cucina', 'chi sono · avvicinati alle cose e [F]', 'chi sono · avvicinati alle cose e toccale']],
    cameretta: [['la cameretta', 'Memorie del Cosmo · avvicinati alle cose e [F]', 'Memorie del Cosmo · avvicinati alle cose e toccale']],
    mostra: [['la mostra', 'le illustrazioni, dopo il disastro · da vicino [F] per guardarle', 'le illustrazioni, dopo il disastro · da vicino toccale per guardarle']],
    hotel: [
      ['la hall', "l'ascensore sul muro di sinistra porta ai giochi", "l'ascensore sul muro di sinistra porta ai giochi"],
      ['il vault', 'la porta rotonda in fondo: un clic e sei nel mondo esterno', 'la porta rotonda in fondo: la tocchi e sei nel mondo esterno'],
      ['il cabinato', 'nell\'angolo dopo la reception: GODKILLER, si gioca', 'nell\'angolo dopo la reception: GODKILLER, si gioca']
    ],
    ascensore: [['i giochi', 'bottone [1]: lucidus · bottone [2]: il fanciullo · bottone [3]: punkman · la porta alle spalle: torni all\'hotel', 'tocca il bottone 1 (lucidus) il 2 (il fanciullo) o il 3 (punkman) · la porta alle spalle: torni all\'hotel']],
    gioco1: [
      ['il fanciullo', 'avvicinati: ti parla lui · se ti chiede di giocare, [S] sì, [N] no', 'avvicinati: ti parla lui, e ti chiede se vuoi giocare']
    ],
    gioco2: [
      ['muoviti', '[Shift] corri · [Spazio] salta, anche due volte · [Q] scatto: mentre scatti non ti colpiscono', ['levetta in fondo: corri · SALTA, anche due volte · SCATTO: mentre scatti non ti colpiscono', 'levetta in fondo: corri · SALTA, anche due volte · SCATTO: mentre scatti non ti colpiscono']],
      ['le armi', 'pistola, mitra e fucile sono già tuoi: [1] [2] [6] o la rotella · tasto destro: miri · i colpi della pistola non finiscono mai', 'pistola, mitra e fucile sono già tuoi · i colpi della pistola non finiscono mai'],
      ['le lampade', 'chi abbatti lascia lampade: sono i soldi', 'chi abbatti lascia lampade: sono i soldi'],
      ['il negozio', "l'uomo lanterna al bancone vende altre armi e difese: [F] vicino a lui", "tocca l'uomo lanterna al bancone: altre armi e difese"],
      ['le difese', '[B] scegli cosa costruire · [V] lo metti · [V] tenuto ripara', 'COSTRUISCI sceglie · METTI lo mette · METTI tenuto ripara', '#cmd [data-c=metti]'],
      ['le ondate', 'arrivano ogni 2 minuti, sempre di più · [R] ricarica · [M] mappa · [T] torcia', ['arrivano ogni 2 minuti, sempre di più · il tasto rosso colpisce', 'arrivano ogni 2 minuti, sempre di più · tocca dove vuoi colpire']]
    ],
    gioco3: [
      ['i denti', 'cammina con W A S D: mangiali tutti e il labirinto cambia', 'cammina con la levetta: mangiali tutti e il labirinto cambia'],
      ['gli occhi grandi', 'ti danno la mascella: per qualche secondo i mostri blu si mangiano · poi [clic] o [Spazio] li sputi addosso agli altri', 'ti danno la mascella: per qualche secondo i mostri blu si mangiano · poi SPUTA li tira addosso agli altri'],
      ['l\'uscita', 'la porta dell\'ascensore è alle spalle di dove parti', 'esci ✕ in alto a destra, o la porta dell\'ascensore alle spalle di dove parti']
    ],
    fuori: [
      ['muoviti', '[Shift] corri · [Spazio] salta, anche due volte · [Q] scatto: mentre scatti non ti colpiscono', ['levetta in fondo: corri · trascina a destra: guardi · SALTA, anche due volte · SCATTO: mentre scatti non ti colpiscono', 'levetta in fondo: corri · muovi il telefono: guardi · SALTA, anche due volte · SCATTO: mentre scatti non ti colpiscono']],
      ['l\'antenna', 'la città è ancora tranquilla. segui il rombo fino alla piazza, sotto l\'occhio, e attacca l\'antenna con [F]', 'la città è ancora tranquilla. segui il rombo fino alla piazza, sotto l\'occhio, e tocca l\'antenna'],
      ['il gancio', 'guarda un aggancio azzurro sui tetti e premi [E]', 'guarda in alto verso i tetti: quando si accende GANCIO, toccalo'],
      ['la canzone', 'parte dall\'inizio, e la gente si trasforma. poi ti vengono addosso tutti: resisti lì finché la canzone finisce e il ripetitore è tuo. agli altri: raggiungi il rombo e premi [F]', 'parte dall\'inizio, e la gente si trasforma. poi ti vengono addosso tutti: resisti lì finché la canzone finisce e il ripetitore è tuo. agli altri: raggiungi il rombo e tocca il ripetitore'],
      ['le mani', '[G] pugni · tieni premuto [G]: afferri chi hai davanti, e ti fa da scudo · poi [G] lo lanci, clic lo strappi', 'AFFERRA prende chi hai davanti, e ti fa da scudo · poi LANCIA lo tira addosso agli altri; tenuto premuto, lo strappi'],
      ['le teste', 'chi cade ti lascia teste di margherita: dal robot gentile diventano armi. [M] apre la mappa', 'chi cade ti lascia teste di margherita: dal robot gentile diventano armi. tocca la mappa per aprirla']
    ],
    /* le cose dentro le zone: la prima volta che si aprono */
    'negozio-lucidus': [
      ["l'uomo lanterna", 'tocca una cosa per comprarla · in alto le lampade che hai', 'tocca una cosa per comprarla · in alto le lampade che hai'],
      ['le difese', 'sacchi, mattoni, torrette, trappole: nel labirinto le metti con [B] e [V]', 'sacchi, mattoni, torrette, trappole: nel labirinto COSTRUISCI e METTI'],
      ['chiudi', '[Esc] o la ✕ · si torna a giocare', 'la ✕ · si torna a giocare']
    ],
    'robot-lucidus': [
      ['il robot', 'ti segue e spara. [H] gli dici: resta qui, oppure seguimi', 'ti segue e spara. ORDINE gli dici: resta qui, oppure seguimi'],
      ['se cade', 'non è perso: guardalo da vicino e tieni premuto [V] entro 45 secondi. costa qualche lampada', 'non è perso: guardalo da vicino e tieni premuto METTI entro 45 secondi. costa qualche lampada'],
      ['il grado', 'più ne spegne, più diventa forte: un cerchio azzurro sulle braccia, poi due d\'oro', 'più ne spegne, più diventa forte: un cerchio azzurro sulle braccia, poi due d\'oro']
    ],
    'casa-fanciullo': [
      ['nascondino', 'lui conta davanti alla TANA, girato verso il muro. intanto tu cerca i conigli bianchi che ha nascosto: ti seguono in fila', 'lui conta davanti alla TANA, girato verso il muro. intanto tu cerca i conigli bianchi che ha nascosto: ti seguono in fila'],
      ['tana libera tutti', 'quando li hai tutti corri alla tana. se ti vede ti insegue: gattona sotto i tavoli, salta sui mobili, sfonda le cose. nasconditi sotto un mobile BASSO', 'quando li hai tutti corri alla tana. se ti vede ti insegue: gattona sotto i tavoli, salta sui mobili, sfonda le cose. nasconditi sotto un mobile BASSO'],
      ['la mano', 'quando alza il braccio, scansati. se la infila sotto il mobile, spostati o pungila', 'quando alza il braccio, scansati. se la infila sotto il mobile, spostati o pungila'],
      ['piano', 'vasi, libri e sedie sono veri: se li urti cadono, e lui sente. chi corre [Maiusc] fa rumore · l\'occhio in alto dice quanto ti sta vedendo', 'vasi, libri e sedie sono veri: se li urti cadono, e lui sente. chi corre fa rumore · l\'occhio in alto dice quanto ti sta vedendo'],
      ['quello che hai in mano', '[clic] punge e schiaccia · [tasto destro] il rampino: sali sui mobili, tiri a te un coniglio o un oggetto · [G] il buco portatile: ci casca chi ci passa, anche tu · [Spazio] salta', 'PUNGE schiaccia · RAMPINO sale sui mobili, o tira a te un coniglio · BUCO: ci casca chi ci passa, anche tu · SALTA']
    ]
  };

  var css = document.createElement('style');
  css.textContent =
    '#tut3d{position:fixed;inset:0;z-index:70;display:flex;align-items:flex-end;justify-content:center;padding:0 16px calc(48px + env(safe-area-inset-bottom,0px));' +
      'background:linear-gradient(transparent 30%,rgba(0,0,0,.78));opacity:0;transition:opacity .3s;-webkit-tap-highlight-color:transparent;cursor:pointer}' +
    '#tut3d.su{opacity:1}' +
    '#tut3d .tc{position:relative;z-index:72;width:min(560px,100%);padding:18px 20px 14px;background:rgba(6,5,5,.92);border:1px solid rgba(232,224,208,.16);border-left:2px solid #c4211c;color:#e8e0d0;font:14px/1.55 Consolas,"Lucida Console",monospace;box-shadow:0 18px 50px rgba(0,0,0,.6)}' +
    '#tut3d .tz{font-size:10px;letter-spacing:.32em;text-transform:uppercase;color:#c4211c;margin-bottom:6px;display:flex;justify-content:space-between}' +
    '#tut3d .tt{font:italic 22px/1.2 Georgia,serif;color:#efe6d2;margin:0 0 8px}' +
    '#tut3d kbd{display:inline-block;min-width:22px;padding:1px 7px;margin:0 2px;border:1px solid rgba(232,224,208,.45);border-bottom-width:3px;border-radius:4px;font:12px Consolas,monospace;text-align:center;color:#fff;background:rgba(255,255,255,.06)}' +
    '#tut3d .tp{display:flex;justify-content:space-between;align-items:center;margin-top:12px;font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:#8a8070}' +
    '#tut3d .tp button{font:inherit;letter-spacing:inherit;text-transform:inherit;color:#a39886;background:none;border:0;padding:8px 0 8px 16px;cursor:pointer}' +
    '#tut3d .pt i{display:inline-block;width:6px;height:6px;border-radius:50%;background:#3a3532;margin-right:5px}#tut3d .pt i.su{background:#c4211c}' +
    '#tut3d .anello{position:fixed;z-index:71;pointer-events:none;border:2px solid #ff3b2b;border-radius:14px;box-shadow:0 0 0 9999px rgba(0,0,0,.55),0 0 22px rgba(255,59,43,.8);animation:tutBatte 1.1s ease-in-out infinite}' +
    '#tut3d .freccia{position:fixed;z-index:71;pointer-events:none;color:#ff3b2b;font:700 26px Consolas,monospace;text-shadow:0 0 10px #000;animation:tutSu .8s ease-in-out infinite alternate}' +
    '@keyframes tutBatte{50%{transform:scale(1.06)}}@keyframes tutSu{to{transform:translateY(-6px)}}' +
        '@media (max-height:480px){#tut3d{padding-bottom:12px}#tut3d .tc{padding:12px 16px 10px;font-size:13px}#tut3d .tt{font-size:18px;margin-bottom:4px}}';
  document.head.appendChild(css);

  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
  var tasti = function (s) { return esc(window.tr ? window.tr(s) : s).replace(/\[([^\]]+)\]/g, '<kbd>$1</kbd>'); };
  var aperto = false, coda = [];

  function mostra(z, touch, ctx) {
    var passi = PASSI[z]; if (!passi) return;
    aperto = true; var i = 0, prima = !!ctx.pausa;
    ctx.pausa = true;
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { }
    var d = document.createElement('div'); d.id = 'tut3d'; d.setAttribute('role', 'dialog');
    document.body.appendChild(d);
    function trova(dove) {
      if (!dove) return null;
      var els = dove.indexOf('testo:') === 0 ? Array.prototype.filter.call(document.querySelectorAll('div,button,span'), function (e) { return e.children.length === 0 && e.textContent.trim() === dove.slice(6); }) : Array.prototype.slice.call(document.querySelectorAll(dove));
      for (var k = 0; k < els.length; k++) { var r = els[k].getBoundingClientRect(); if (r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight && getComputedStyle(els[k]).visibility !== 'hidden') return r; }
      return null;
    }
    function disegna() {
      var p = passi[i];
      d.innerHTML = '<div class="tc"><div class="tz"><span>come si gioca</span><span class="pt">' + passi.map(function (_, k) { return '<i' + (k === i ? ' class="su"' : '') + '></i>'; }).join('') + '</span></div>' +
        '<div class="tt">' + esc(p[0]) + '</div><div>' + tasti(touch ? (Array.isArray(p[2]) ? p[2][ctx.comandi && ctx.comandi.tipo === 'giro' ? 1 : 0] : p[2]) : p[1]) + '</div>' +
        '<div class="tp"><span>' + (touch ? 'tocca' : 'clic o un tasto') + (i < passi.length - 1 ? ' · avanti' : ' · si gioca') + '</span><button type="button" class="salta">salta tutto</button></div></div>';
      var r = trova(p[3]);   // la cosa vera, illuminata: si vede dove sta
      if (r) {
        var m = 8, an = document.createElement('div'); an.className = 'anello';
        an.style.left = (r.left - m) + 'px'; an.style.top = (r.top - m) + 'px'; an.style.width = (r.width + m * 2) + 'px'; an.style.height = (r.height + m * 2) + 'px';
        d.appendChild(an);
        var fr = document.createElement('div'); fr.className = 'freccia'; var sotto = r.top < innerHeight / 2;
        fr.textContent = sotto ? '\u2191' : '\u2193';
        fr.style.left = (r.left + r.width / 2 - 8) + 'px'; fr.style.top = (sotto ? r.bottom + m + 6 : r.top - m - 36) + 'px';
        d.appendChild(fr);
        var tc = d.querySelector('.tc'); if (tc && r.top > innerHeight * 0.5) { d.style.alignItems = 'flex-start'; d.style.paddingTop = 'calc(70px + env(safe-area-inset-top,0px))'; } else { d.style.alignItems = ''; d.style.paddingTop = ''; }
      } else { d.style.alignItems = ''; d.style.paddingTop = ''; }
    }
    function fine() {
      if (!aperto) return; aperto = false;
      visti[z] = 1; salva();
      removeEventListener('keydown', tasto, true);
      d.classList.remove('su'); setTimeout(function () { d.remove(); }, 300);
      ctx.pausa = prima;
      if (coda.length) { var c = coda.shift(); setTimeout(function () { mostra(c, touch, ctx); }, 400); }
    }
    function avanti() { if (++i >= passi.length) fine(); else disegna(); }
    function tasto(e) { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); fine(); return; } e.stopPropagation(); e.preventDefault(); avanti(); }
    d.addEventListener('pointerdown', function (e) {
      e.stopPropagation(); e.preventDefault();
      if (e.target.closest && e.target.closest('.salta')) { Object.keys(PASSI).forEach(function (k) { visti[k] = 1; }); coda.length = 0; fine(); return; }   // salta: niente piu' tutorial
      avanti();
    });
    addEventListener('keydown', tasto, true);
    disegna();
    requestAnimationFrame(function () { d.classList.add('su'); });
  }

  window.Tutorial3D = {
    zona: function (z, touch, ctx) {
      if (visti[z] || !PASSI[z]) return;
      if (aperto) { if (coda.indexOf(z) < 0) coda.push(z); return; }
      // aspetta che la schermata d'attesa si chiuda, e un attimo per guardarsi intorno
      var prova = function () {
        var L = document.getElementById('loading'), lv = L && getComputedStyle(L).display !== 'none' && +getComputedStyle(L).opacity > 0.05 && L.offsetWidth > 0;
        if ((window.Attesa && window.Attesa.aperta) || lv || document.getElementById('sceltaC') || (touch && ctx.opz && !ctx.opz.comandi && ctx.comandi && !/[?&]auto\b/.test(location.search))) { setTimeout(prova, 300); return; }
        setTimeout(function () { if (!visti[z] && !aperto) mostra(z, touch, ctx); }, 900);
      };
      prova();
    },
    cosa: function (k, touch, ctx) { if (visti[k] || !PASSI[k]) return; if (aperto) { if (coda.indexOf(k) < 0) coda.push(k); return; } setTimeout(function () { if (!visti[k] && !aperto) mostra(k, touch, ctx); }, 350); },   // una cosa dentro una zona (un negozio, un gioco che parte)
    rivedi: function () { visti = {}; salva(); }
  };
})();
