/* =========================================================
   LA SCHERMATA D'ATTESA: come nei giochi.
   Ogni caricamento del sito 3D (l'apertura della pagina, le porte che
   aprono una stanza ancora da costruire, le stanze corrotte di "fuori")
   mostra un'illustrazione dell'archivio, il suo nome, un racconto breve
   e un consiglio per il posto dove si sta andando. In basso a destra
   l'occhio che gira e la riga di quello che succede davvero.
   - Le immagini sono copie leggere (1100 px) di /illustrazioni, in kaoss3d/attesa/.
   - Se l'attesa dura, l'illustrazione cambia (ogni 14 s).
   - window.Attesa: apri({ luogo, nome, stato, corrotta }) -> Promise, stato(t), chiudi(), aperta.
   I testi sono qui sotto: si riscrivono senza toccare altro.
   ========================================================= */
(function () {
  var DIR = 'kaoss3d/attesa/';
  var TAVOLE = [
    { f: '3', t: 'Protezione', s: 'serie: proteggi ciò che era', x: 'Un coniglio bianco, e troppe mani per tenerlo. Ognuna dice di proteggerlo, nessuna lo lascia andare. Si racconta che fosse l\'ultima cosa pulita rimasta prima del rumore: da allora chi lo trova lo stringe, e chi lo stringe lo sporca.' },
    { f: '4', t: 'Ricorda chi sei', x: 'Lo dice la mano che indica, lo dice la scritta, lo dice anche la cosa con l\'occhio giallo che aspetta alle spalle. Ricordare è l\'unica difesa che il sito non riesce a cancellare: per questo ci prova ogni volta che una stanza si carica.' },
    { f: '5', t: 'Nascondi le mani', x: '«Piccolo, nascondi le mani. Tutto andrà bene.» È scritto sul sacco, con una grafia da bambino. Il pagliaccio col cappuccio entra sempre dalla cucina e sorride come chi è di casa. Il coniglio, dietro, ha già visto come finisce.' },
    { f: '6', t: 'Ricordo di terra', x: 'La lumaca non ha fretta: è l\'unica che sappia la strada fra le rovine. Il pagliaccio indica la città dove una ballerina danza ancora sopra le macerie, e i carri armati dormono nell\'erba. È tutto quello che resta della terra: un ricordo che va piano.' },
    { f: '9', t: 'Pagliaccio', x: 'Ha due occhi di colore diverso: uno guarda te, l\'altro la città che brucia alle sue spalle. Nessuno ricorda quando è arrivato. Per le strade lo chiamano solo il Pagliaccio, e quando sorride le finestre si spengono una alla volta.' },
    { f: '10', t: 'Dormi e sogna', x: 'Il televisore trasmette il segnale di prova a un bosco che non dorme mai. Qualcuno si è addormentato davanti allo schermo, e qualcun altro gli si è seduto accanto. Dormi e sogna: finché sogni, lui resta lì a guardarti.' },
    { f: '11', t: 'Nella bottiglia', x: 'Sotto l\'albero rosa c\'è chi tiene il coniglio chiuso in una bottiglia e lo mostra a tutti, puntando il dito. Le ombre intorno indicano anche loro, ma non dicono cosa. Ciò che è chiuso nel vetro non invecchia, e non respira.' },
    { f: '13', t: 'Stretta', x: 'Una sagoma senza volto e il coniglio, in mezzo a un bosco che si è fatto cenere. Stringere è il primo modo di amare e l\'ultimo modo di trattenere. Il coniglio, per una volta, non scappa.' },
    { f: '14', t: 'Funambolo', x: 'Due mani tengono il filo, qualcuno ci cammina sopra, e sotto gira il vortice. Le ombre in basso aspettano di vedere da che parte cadrà. Chi tiene il filo non ha mai detto per quanto ancora.' },
    { f: '15', t: 'Persa nel bosco', x: 'Il volto è diventato segnale: righe, colori, niente più occhi. Intorno i conigli neri stanno fermi, come chi aspetta che qualcuno si ricordi la strada. Nel bosco ci si perde in fretta; ritrovarsi è un caricamento lungo.' },
    { f: 'impegno', t: 'Impegno', x: 'Tre volti sotto lo stesso cappuccio rosso: uno si copre la bocca, uno ride, uno piange e ride insieme. L\'impegno è una promessa che si mantiene anche quando costa. Loro l\'hanno mantenuta fino in fondo.' },
    { f: 'pasaggio', t: 'Passaggio', x: 'La lumaca tira la corda e tutti la seguono: chi corre, chi va in bicicletta, il vecchio col bastone, il cane, i bambini per mano. In fondo c\'è una bocca aperta che non si chiude mai. Il passaggio è uno solo, e lo attraversano tutti.' },
    { f: 'simboli', t: 'Sono solo simboli', x: '«Sono solo simboli!» dice la figura col cappuccio, e dentro di lei si apre una stanza vuota con una finestra. L\'albero, la lumaca col cannone, il coniglio stretto in grembo: ogni cosa vuol dire qualcosa, e nessuno la spiega. Nel sito è tutto un simbolo. Anche tu.' },
    { f: 'whisky', t: 'Whisky', x: 'Ha più occhi di quanti ne servano e un sorriso che non finisce. Dicono che arrivi dopo il terzo bicchiere, quando la stanza smette di stare ferma. Non fa niente: ti guarda e basta. È peggio.' }
  ];
  // le tavole che si addicono a un posto (le altre possono uscire lo stesso, più di rado)
  var ADATTE = {
    fuori: ['9', '6', 'pasaggio', 'simboli', '14'], corrotta: ['impegno', '10', '4', '15', 'whisky'],
    gioco1: ['5', '3', '13'], gioco2: ['11', '14', 'impegno'], gioco3: ['9', 'whisky', '14'], cameretta: ['10', '5', '13'], mostra: ['simboli', '3', '11'],
    cucina: ['5', 'whisky'], corridoio: ['4', '15', 'pasaggio'], live: ['10', '3', '13'], sala: ['10', '11']
  };
  var CONSIGLI = {
    fuori: [
      'la Madre delle margherite: prima i petali, poi la faccia. Quando si accuccia, salta.',
      'il Ragno di ferro: i serbatoi arancioni sulla schiena e gli occhi rossi sono i punti deboli. La riga rossa ti cerca, poi spara: scansati.',
      'i rampicanti aspettano sui muri che danno sulla strada. Guarda in alto prima di attraversare.',
      'le porte con la lampada rossa portano in una stanza del sito, corrotta e vuota.',
      'le auto ferme si rompono a colpi, come le rovine.',
      'T viaggia coi tombini: le fogne portano lontano. M apre la mappa.',
      'le margherite e le loro ondate arrivano spesso: le teste che lasciano valgono.'
    ],
    corrotta: ['le cose della stanza non si toccano: si esce solo dalla porta rossa alle spalle.', 'è la stessa stanza, ma non c\'è nessuno. Le luci tremano: non è un guasto.'],
    gioco2: ['le casse si aprono con E, o toccandole: romperle resta possibile.', 'le ondate della Lucidus Company crescono: tieni d\'occhio le munizioni.'],
    corridoio: ['ogni porta numerata è una stanza del sito: la II è Radio KaOsS. Le scale LIMINAL scendono alla metro.', 'i manifesti portano nel resto del sito.', 'le sagome nere passano e basta. Se ne colpisci una, sparisce.'],
    sala: ['al bancone c\'è chi trasmette: vai a sentirlo. La porta in fondo torna in piazza.'],
    live: ['tocca il telo verde: si entra in Radio KaOsS live. Il monitor del bancone apre il gioco della radio.', 'la lampadina non si spegne mai del tutto. Non chiederle perché.'],
    ascensore: ['il bottone 1 è Lucidus, il bottone 2 è il fanciullo, il bottone 3 è Punkman 3D.'],
    gioco1: ['in ogni stanza c\'è un\'uscita da trovare. La fiamma si piega da quella parte.', 'non serve ammazzarli tutti. Serve uscire.', 'gli insetti crescono, stanza dopo stanza.', 'se senti il carillon, vai sotto un mobile. In alto ti prende.', 'gli stuzzicadenti della balestrina sono contati. Quello che hai in mano no.', 'mira al bordo di un mobile e lancia il rampino: sali.'],
    gioco3: ['mangia tutti i denti. L\'occhio grande ti dà la mascella: per un po\' mordi tu.', 'ogni labirinto è un posto nuovo: non torna mai uguale.', 'i due portali viola ai lati sono la stessa porta.', 'la cresta dice chi è: il primo ti sta dietro, il secondo ti taglia la strada.'],
    mostra: ['le illustrazioni sono appese anche qui, in un museo dopo il disastro.'],
    tutti: ['Esc apre il menu: lì ci sono i comandi e la qualità.', '1 2 3 cambiano arma, R ricarica, il tasto destro (o C) mira.', 'da vicino le cose si usano: F sul computer, un tocco sul telefono.', 'spazio salta. Shift corre.']
  };

  var css = document.createElement('style');
  css.textContent = [
    '.at{position:absolute;inset:0;z-index:1;display:grid;grid-template-columns:minmax(0,1.2fr) minmax(300px,1fr);align-items:center;color:#e8e0d0;pointer-events:none;text-align:left}',
    '.at-quadro{position:relative;height:100%;overflow:hidden}',
    // l'immagine prende la sua misura vera (niente object-fit), cosi' la sfumatura dei bordi cade sui suoi bordi
    '.at-quadro img{position:absolute;left:50%;top:50%;width:auto;height:auto;max-width:90%;max-height:86%;opacity:0;transition:opacity 1.1s;-webkit-mask-image:linear-gradient(90deg,transparent,#000 9%,#000 91%,transparent),linear-gradient(transparent,#000 9%,#000 91%,transparent);-webkit-mask-composite:source-in;mask-image:linear-gradient(90deg,transparent,#000 9%,#000 91%,transparent),linear-gradient(transparent,#000 9%,#000 91%,transparent);mask-composite:intersect;transform:translate(-50%,-50%);animation:at-zoom 24s ease-out forwards}',
    '.at-quadro img.su{opacity:1}',
    '@keyframes at-zoom{from{transform:translate(-50%,-50%) scale(1)}to{transform:translate(-51%,-50.6%) scale(1.09)}}',
    '.at-testi{padding:0 6vw 0 1vw;max-width:600px;transition:opacity .6s}',
    '.at.cambia .at-testi,.at.cambia .at-quadro img{opacity:0}',
    '.at-luogo{font:12px Consolas,"Lucida Console",monospace;letter-spacing:.32em;text-transform:uppercase;color:#c4211c;text-shadow:0 0 10px rgba(196,33,28,.55)}',
    '.at-titolo{font:italic 400 clamp(28px,3.3vw,46px)/1.1 Georgia,"Times New Roman",serif;color:#efe6d2;margin:16px 0 6px;letter-spacing:.01em;text-shadow:0 2px 18px rgba(0,0,0,.9)}',
    '.at-serie{font:12px Consolas,monospace;color:#8a8070;letter-spacing:.14em;text-transform:lowercase}',
    '.at-riga{height:1px;width:72%;margin:20px 0;background:linear-gradient(90deg,#c4211c,rgba(196,33,28,0))}',
    '.at-testo{margin:0;font:16px/1.7 Georgia,"Times New Roman",serif;color:#cfc5b2;text-shadow:0 1px 8px rgba(0,0,0,.9)}',
    '.at-consiglio{margin:24px 0 0;padding-left:12px;border-left:2px solid #6a1814;font:13px/1.55 Consolas,monospace;color:#a39886}',
    '.at-consiglio b{color:#c4211c;font-weight:400;letter-spacing:.2em;text-transform:uppercase;font-size:11px;display:block;margin-bottom:4px}',
    '.at-basso{position:absolute;right:4vw;bottom:max(22px,env(safe-area-inset-bottom));display:flex;align-items:center;gap:12px;max-width:70vw}',
    '.at-basso p,.at-basso .at-stato{margin:0!important;padding:0!important;background:none!important;border:0!important;font:14px Consolas,monospace;color:#e8e0d0;text-align:right}',
    '.at-sigillo{width:30px;height:30px;flex:none}',
    '.at-sigillo .anello{transform-box:fill-box;transform-origin:center;animation:at-gira 3.2s linear infinite}',
    '.at-sigillo .pupilla{transform-box:fill-box;transform-origin:center;animation:at-batte 1.6s ease-in-out infinite}',
    '@keyframes at-gira{to{transform:rotate(360deg)}}',
    '@keyframes at-batte{50%{transform:scale(.55)}}',
    // le stanze corrotte: l'illustrazione malata, che scatta
    '.at.corrotta .at-quadro img{filter:grayscale(.5) sepia(.7) hue-rotate(-28deg) saturate(2.4) contrast(1.25) brightness(.85)}',
    '.at.corrotta .at-quadro{animation:at-scatto 2.7s steps(1) infinite}',
    '@keyframes at-scatto{0%,100%{transform:none;filter:none}61%{transform:translate(-6px,1px) skewX(-2deg);filter:hue-rotate(40deg)}63%{transform:translate(4px,-2px)}65%{transform:none}88%{transform:translate(2px,0) scaleY(1.02)}89%{transform:none}}',
    '.at.corrotta .at-titolo{color:#ff4a3a;text-shadow:2px 0 0 rgba(0,255,220,.35),-2px 0 0 rgba(255,0,60,.5)}',
    // il velo che copre il gioco quando la schermata si apre a partita in corso
    '#attesa{position:fixed;inset:0;z-index:65;display:none;opacity:0;transition:opacity .35s;background:radial-gradient(ellipse at 35% 50%,#120c0b 0%,#040404 70%)}',
    '#attesa::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.22) 0 1px,transparent 1px 3px)}',
    '#loading.con-attesa>h1{display:none}',
    '#loading.con-attesa>canvas{opacity:.3}',
    '#loading.con-attesa .at{background:linear-gradient(90deg,rgba(4,4,4,.6),rgba(4,4,4,.88) 58%)}',
    '@media (max-width:760px),(orientation:portrait){',
    ' .at{grid-template-columns:1fr;grid-template-rows:44vh auto;align-items:start}',
    ' .at-quadro img{max-width:100%;max-height:96%;-webkit-mask-image:linear-gradient(#000 72%,transparent);mask-image:linear-gradient(#000 72%,transparent);-webkit-mask-composite:source-over;mask-composite:add}',
    ' .at-testi{padding:4px 7vw 90px;max-width:none}',
    ' .at-titolo{font-size:26px;margin:10px 0 4px}',
    ' .at-testo{font-size:14px;line-height:1.6}',
    ' .at-riga{margin:12px 0}',
    ' .at-consiglio{margin-top:14px;font-size:12px}',
    '}',
    // il telefono in orizzontale: lo schermo e' basso, i testi si stringono e lasciano posto alla riga di sotto (prima ci finivano sopra)
    '@media (max-height:540px) and (orientation:landscape){',
    ' .at-testi{padding:0 4vw 58px 1vw;align-self:center}',
    ' .at-luogo{font-size:10px}',
    ' .at-titolo{font-size:22px;margin:6px 0 2px}',
    ' .at-serie{font-size:10px}',
    ' .at-riga{margin:8px 0}',
    ' .at-testo{font-size:12.5px;line-height:1.5;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}',
    ' .at-consiglio{margin-top:8px;font-size:11px;line-height:1.4}',
    ' .at-basso{bottom:max(10px,env(safe-area-inset-bottom))}',
    ' .at-basso p,.at-basso .at-stato{font-size:11px}',
    '}'
  ].join('\n');
  document.head.appendChild(css);

  var SIGILLO = '<svg class="at-sigillo" viewBox="0 0 40 40" aria-hidden="true"><circle class="anello" cx="20" cy="20" r="17" fill="none" stroke="#c4211c" stroke-width="1.3" stroke-dasharray="5 3"/><path d="M5 20Q20 7 35 20Q20 33 5 20Z" fill="none" stroke="#e8e0d0" stroke-width="1.2"/><circle class="pupilla" cx="20" cy="20" r="4.6" fill="#c4211c"/></svg>';

  function scheletro() {
    var d = document.createElement('div'); d.className = 'at';
    d.innerHTML = '<div class="at-quadro"><img alt="" decoding="async"></div>' +
      '<div class="at-testi"><div class="at-luogo"></div><h2 class="at-titolo"></h2><div class="at-serie"></div><div class="at-riga"></div><div class="at-testo"></div><div class="at-consiglio"><b>consiglio</b><span></span></div></div>' +
      '<div class="at-basso">' + SIGILLO + '</div>';
    return d;
  }
  function q(d, s) { return d.querySelector(s); }

  // l'ultima tavola vista non torna subito (si ricorda per la sessione)
  var ultime = [];
  try { ultime = JSON.parse(sessionStorage.getItem('attesa-viste') || '[]'); } catch (e) { }
  function scegli(luogo) {
    var pref = ADATTE[luogo] || [];
    var lista = TAVOLE.filter(function (t) { return ultime.indexOf(t.f) < 0; });
    if (!lista.length) lista = TAVOLE.slice();
    var buone = lista.filter(function (t) { return pref.indexOf(t.f) >= 0; });
    var t = buone.length && Math.random() < 0.65 ? buone[Math.floor(Math.random() * buone.length)] : lista[Math.floor(Math.random() * lista.length)];
    ultime.push(t.f); if (ultime.length > 6) ultime.shift();
    try { sessionStorage.setItem('attesa-viste', JSON.stringify(ultime)); } catch (e) { }
    return t;
  }
  function consiglio(luogo) {
    var l = (CONSIGLI[luogo] || []).concat(CONSIGLI[luogo] || []).concat(CONSIGLI.tutti);   // quelli del posto escono il doppio
    return l[Math.floor(Math.random() * l.length)];
  }
  // il testo delle stanze corrotte: qualche lettera se n'è andata
  function guasta(s) { return s.replace(/\S/g, function (c) { return Math.random() < 0.05 ? '▒░▓'[Math.floor(Math.random() * 3)] : c; }); }

  function riempi(d, o) {
    var t = scegli(o.luogo), img = q(d, '.at-quadro img');
    img.classList.remove('su'); img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
    img.onload = function () { img.classList.add('su'); };
    img.onerror = function () { img.removeAttribute('src'); };
    img.src = DIR + t.f + '.jpg'; img.alt = t.t;
    if (img.complete && img.naturalWidth) img.classList.add('su');
    d.classList.toggle('corrotta', !!o.corrotta);
    q(d, '.at-luogo').textContent = o.nome || '';
    q(d, '.at-titolo').textContent = t.t;
    q(d, '.at-serie').textContent = t.s || 'illustrazione · dall\'archivio';
    q(d, '.at-testo').textContent = o.corrotta ? guasta(t.x) : t.x;
    q(d, '.at-consiglio span').textContent = consiglio(o.corrotta ? 'corrotta' : o.luogo);
  }

  // se l'attesa dura, la tavola cambia: col tempo che passa davvero, fermo quando la schermata non c'è
  function giraTavole(d, o, viva) {
    var t0 = performance.now(), acc = 0;
    function ciclo(now) {
      if (!viva()) return;
      acc += Math.min(0.1, (now - t0) / 1000); t0 = now;
      if (acc > 14) { acc = 0; d.classList.add('cambia'); setTimeout(function () { if (viva()) { riempi(d, o); d.classList.remove('cambia'); } }, 650); }
      requestAnimationFrame(ciclo);
    }
    requestAnimationFrame(ciclo);
  }

  /* 1) il caricamento della pagina: la schermata si monta dentro #loading, sopra il codice che scorre */
  var L = document.getElementById('loading');
  if (L) {
    var m = /[?&]stanza=([a-z0-9]+)/i.exec(location.search), z0 = m ? m[1] : 'corridoio';
    var h1 = L.querySelector('h1'), p = document.getElementById('loading-step');
    var d0 = scheletro(); L.appendChild(d0); L.classList.add('con-attesa');
    var o0 = { luogo: z0, nome: h1 ? h1.textContent : 'sito 3D' };
    riempi(d0, o0);
    if (p) q(d0, '.at-basso').insertBefore(p, q(d0, '.at-basso').firstChild);
    giraTavole(d0, o0, function () { return document.body.contains(L) && !L.hidden; });
  }

  /* 2) a partita in corso: un velo tutto suo, sopra il gioco */
  var V = document.createElement('div'); V.id = 'attesa'; V.setAttribute('role', 'status');
  var dV = scheletro(); V.appendChild(dV);
  var statoV = document.createElement('span'); statoV.className = 'at-stato'; q(dV, '.at-basso').insertBefore(statoV, q(dV, '.at-basso').firstChild);
  var aperta = false, giro = 0;
  function monta() { if (!V.parentNode) document.body.appendChild(V); }

  window.Attesa = {
    get aperta() { return aperta; },
    apri: function (o) {
      o = o || {}; monta();
      aperta = true; var mio = ++giro;
      riempi(dV, o); statoV.textContent = o.stato || 'si carica…';
      V.style.display = 'block';
      giraTavole(dV, o, function () { return aperta && giro === mio; });
      return new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(function () { V.style.opacity = '1'; setTimeout(r, 360); }); }); });
    },
    stato: function (t) { statoV.textContent = t; },
    chiudi: function () {
      if (!aperta) return; aperta = false; var mio = giro;
      V.style.opacity = '0';
      setTimeout(function () { if (!aperta && giro === mio) V.style.display = 'none'; }, 380);
    }
  };
})();
