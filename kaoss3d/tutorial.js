/* =========================================================
   IL TUTORIAL DEL SITO 3D — minimo, una zona alla volta.
   La prima volta che si entra in un posto (la sala, il corridoio, la metro,
   la hall, i giochi, il bunker, fuori...) compaiono due o tre cartelli:
   cosa si fa qui e con quali tasti (o tocchi). Un tocco (o un tasto) e si
   va avanti; dopo l'ultimo il gioco parte. «salta» li toglie tutti.
   Mentre i cartelli sono aperti il gioco e' fermo (ctx.pausa).
   Visto una volta, non torna (localStorage 'kaoss/tutorial').
   window.Tutorial3D.zona(z, touch, ctx)
   ========================================================= */
(function () {
  'use strict';
  var SALVA = 'kaoss/tutorial';
  var visti = {};
  try { visti = JSON.parse(localStorage.getItem(SALVA) || '{}'); } catch (e) { }
  var salva = function () { try { localStorage.setItem(SALVA, JSON.stringify(visti)); } catch (e) { } };

  /* [titolo, computer, telefono]: frasi corte. I tasti fra [ ] diventano tasti disegnati */
  var PASSI = {
    sala: [
      ['muoviti', '[W][A][S][D] cammini · il mouse guarda · [Shift] corri · [spazio] salti', 'la levetta a sinistra cammina · trascina il dito per guardare'],
      ['usa le cose', 'avvicinati e premi [F]', 'avvicinati e tocca'],
      ['il menu', '[Esc] ferma tutto: comandi, opzioni, uscita', 'il tasto [❚❚] in alto: comandi, opzioni, uscita']
    ],
    live: [['la stanza del live', 'qui suona la radio · la porta alle spalle torna in sala', 'qui suona la radio · la porta alle spalle torna in sala']],
    corridoio: [
      ['il corridoio', 'ogni porta è una stanza del sito', 'ogni porta è una stanza del sito'],
      ['la metro', 'la mappa sul muro: scegli una fermata e ci vai', 'tocca una fermata sulla mappa e ci vai']
    ],
    metro: [
      ['il biglietto', 'prima la macchinetta: senza biglietto non si sale', 'prima la macchinetta: senza biglietto non si sale'],
      ['il treno', 'scegli la fermata sulla mappa, poi entra dalla porta', 'tocca la fermata sulla mappa, poi entra dalla porta']
    ],
    cinema: [['il cinema', 'i video di Visual & AI · avvicinati allo schermo e premi [F]', 'i video di Visual & AI · tocca lo schermo']],
    cucina: [['la cucina', 'chi sono · guarda e tocca le cose con [F]', 'chi sono · tocca le cose']],
    cameretta: [['la cameretta', 'Memorie del Cosmo · le cose si aprono con [F]', 'Memorie del Cosmo · tocca le cose']],
    mostra: [['la mostra', 'le illustrazioni, dopo il disastro · [F] da vicino per guardarle', 'le illustrazioni, dopo il disastro · toccale da vicino']],
    hotel: [
      ['la hall', "l'ascensore a sinistra porta ai giochi", "l'ascensore a sinistra porta ai giochi"],
      ['il vault', 'la porta rotonda in fondo: il bunker', 'la porta rotonda in fondo: il bunker']
    ],
    ascensore: [['i giochi', '[1] il fanciullo · [2] lucidus', 'il bottone 1 è il fanciullo, il 2 è lucidus']],
    gioco1: [
      ['il fanciullo', 'rispondi sì e sei piccolissimo, in una casa infinita', 'rispondi sì e sei piccolissimo, in una casa infinita'],
      ['scappa', 'la tana nel battiscopa porta avanti · i ragni se ti vedono ti inseguono', 'la tana nel battiscopa porta avanti · i ragni se ti vedono ti inseguono']
    ],
    gioco2: [
      ['il negozio', "l'uomo lanterna vende armi e difese: [F] vicino a lui", "tocca l'uomo lanterna: armi e difese"],
      ['le difese', '[B] scegli · [V] metti · i muri si spaccano a colpi', 'le difese hanno il loro tasto: tocca = metti, tieni = cambia'],
      ['le ondate', 'arrivano ogni 2 minuti, sempre di più · [R] ricarica · [M] mappa', 'arrivano ogni 2 minuti, sempre di più · tieni d\'occhio i colpi']
    ],
    bunker: [
      ['le armi', 'sulla rastrelliera · [1][2][3] cambiano arma · [R] ricarica', 'sulla rastrelliera: toccale per prenderle'],
      ['mira', 'tasto destro (o [C]) mira · clic spara', 'con l\'arma in mano, un tocco spara'],
      ['il portellone', 'in fondo: si esce fuori', 'in fondo: si esce fuori']
    ],
    fuori: [
      ['le teste', 'chi cade lascia una testa di margherita: passaci sopra, è la moneta', 'chi cade lascia una testa di margherita: passaci sopra, è la moneta'],
      ['il negozio', 'il robot gentile della piazza: [F] · [V] metti · [B] cambia', 'tocca il robot gentile della piazza · tocca = metti, tieni = cambia'],
      ['la strada', '[M] la mappa · [T] i tombini · [N] la canzone, quando sei nei guai', 'la mappa e la canzone ♪ hanno il loro tasto']
    ],
    /* le cose dentro le zone: la prima volta che si aprono */
    'negozio-lucidus': [
      ["l'uomo lanterna", 'scegli una cosa e comprala · in alto quello che hai', 'tocca una cosa per comprarla · in alto quello che hai'],
      ['le difese', 'sacchi, mattoni, torrette, trappole: le metti con [B] e [V]', 'sacchi, mattoni, torrette, trappole: le metti col tasto difese'],
      ['chiudi', '[Esc] o la ✕ · si torna a giocare', 'la ✕ · si torna a giocare']
    ],
    'negozio-fuori': [
      ['il robot gentile', 'si paga con le teste di margherita', 'si paga con le teste di margherita'],
      ['cosa vende', 'torrette, sacchi, droni, robot, armi, cure · e la canzone', 'torrette, sacchi, droni, robot, armi, cure · e la canzone'],
      ['chiudi', '[Esc] o la ✕ · si torna a giocare', 'la ✕ · si torna a giocare']
    ],
    'casa-fanciullo': [
      ['sei piccolissimo', 'ogni stanza ha una tana nel battiscopa: è la porta per la dopo', 'ogni stanza ha una tana nel battiscopa: è la porta per la dopo'],
      ['i ragni', 'se ti vedono ti inseguono · se ti prendono, si ricomincia', 'se ti vedono ti inseguono · se ti prendono, si ricomincia']
    ]
  };

  var css = document.createElement('style');
  css.textContent =
    '#tut3d{position:fixed;inset:0;z-index:70;display:flex;align-items:flex-end;justify-content:center;padding:0 16px calc(48px + env(safe-area-inset-bottom,0px));' +
      'background:linear-gradient(transparent 30%,rgba(0,0,0,.78));opacity:0;transition:opacity .3s;-webkit-tap-highlight-color:transparent;cursor:pointer}' +
    '#tut3d.su{opacity:1}' +
    '#tut3d .tc{width:min(560px,100%);padding:18px 20px 14px;background:rgba(6,5,5,.92);border:1px solid rgba(232,224,208,.16);border-left:2px solid #c4211c;color:#e8e0d0;font:14px/1.55 Consolas,"Lucida Console",monospace;box-shadow:0 18px 50px rgba(0,0,0,.6)}' +
    '#tut3d .tz{font-size:10px;letter-spacing:.32em;text-transform:uppercase;color:#c4211c;margin-bottom:6px;display:flex;justify-content:space-between}' +
    '#tut3d .tt{font:italic 22px/1.2 Georgia,serif;color:#efe6d2;margin:0 0 8px}' +
    '#tut3d kbd{display:inline-block;min-width:22px;padding:1px 7px;margin:0 2px;border:1px solid rgba(232,224,208,.45);border-bottom-width:3px;border-radius:4px;font:12px Consolas,monospace;text-align:center;color:#fff;background:rgba(255,255,255,.06)}' +
    '#tut3d .tp{display:flex;justify-content:space-between;align-items:center;margin-top:12px;font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:#8a8070}' +
    '#tut3d .tp button{font:inherit;letter-spacing:inherit;text-transform:inherit;color:#a39886;background:none;border:0;padding:8px 0 8px 16px;cursor:pointer}' +
    '#tut3d .pt i{display:inline-block;width:6px;height:6px;border-radius:50%;background:#3a3532;margin-right:5px}#tut3d .pt i.su{background:#c4211c}' +
    '@media (max-height:480px){#tut3d{padding-bottom:12px}#tut3d .tc{padding:12px 16px 10px;font-size:13px}#tut3d .tt{font-size:18px;margin-bottom:4px}}';
  document.head.appendChild(css);

  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
  var tasti = function (s) { return esc(s).replace(/\[([^\]]+)\]/g, '<kbd>$1</kbd>'); };
  var aperto = false, coda = [];

  function mostra(z, touch, ctx) {
    var passi = PASSI[z]; if (!passi) return;
    aperto = true; var i = 0, prima = !!ctx.pausa;
    ctx.pausa = true;
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { }
    var d = document.createElement('div'); d.id = 'tut3d'; d.setAttribute('role', 'dialog');
    document.body.appendChild(d);
    function disegna() {
      var p = passi[i];
      d.innerHTML = '<div class="tc"><div class="tz"><span>come si gioca</span><span class="pt">' + passi.map(function (_, k) { return '<i' + (k === i ? ' class="su"' : '') + '></i>'; }).join('') + '</span></div>' +
        '<div class="tt">' + esc(p[0]) + '</div><div>' + tasti(touch ? p[2] : p[1]) + '</div>' +
        '<div class="tp"><span>' + (touch ? 'tocca' : 'clic o un tasto') + (i < passi.length - 1 ? ' · avanti' : ' · si gioca') + '</span><button type="button" class="salta">salta</button></div></div>';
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
        if ((window.Attesa && window.Attesa.aperta) || lv) { setTimeout(prova, 300); return; }
        setTimeout(function () { if (!visti[z] && !aperto) mostra(z, touch, ctx); }, 900);
      };
      prova();
    },
    cosa: function (k, touch, ctx) { if (visti[k] || !PASSI[k]) return; if (aperto) { if (coda.indexOf(k) < 0) coda.push(k); return; } setTimeout(function () { if (!visti[k] && !aperto) mostra(k, touch, ctx); }, 350); },   // una cosa dentro una zona (un negozio, un gioco che parte)
    rivedi: function () { visti = {}; salva(); }
  };
})();
