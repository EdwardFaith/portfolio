# PROMPT — GODKILLER: il gioco perfetto, curato fino in fondo

Sei Opus. Hai libertà di progettare: qui sotto c'è la visione, il livello di qualità che voglio e i paletti. Come arrivarci lo decidi tu. Leggi prima il codice che c'è e riusalo dove regge; riscrivi dove non regge.

Contesto: repo del portfolio di un artista (testi e commenti in italiano). L'utente scrive di fretta e vuole un risultato rifinito, non una bozza.
Regole: NON cancellare le versioni vecchie (`godkiller/`, `godkiller-deicida/`, `godkiller-avvio.js`) senza chiedere. NON fare commit senza chiedere. Fai solo quello che c'è qui. Testi del gioco CORTI: una cosa per volta, poche righe, mai pareti di testo (briefing compreso).

## Cos'è GODKILLER
Un gioco 2D dall'alto, ultra-violento, a missioni a contratto, dentro un cabinato del sito (bunker 3D `kaoss3d/bunker.js`, e cabinet del ministero nel museo 2D `museo/ministero.js`). Sei Nove, soldato a contratto della Edward Industries. È PRIMA che Edward White uccida Dio: la Edward è in guerra contro la FLOTTA DI DIO e compra soldati.

## La storia
- Si parte dal basso: i PRETI scappati per la galassia (cappellani, inquisitori, celebranti nascosti su stazioni di confine). Contratti piccoli, bersagli umani.
- Man mano la guerra sale: il culto e i suoi fedeli, la flotta di Dio, i cori celesti, e oltre il cielo. A ogni salto il nemico smette di somigliare a una persona: soldati d'armatura e oro, droni, angeli geometrici, ruote di occhi, luce che ha una forma, cose che non dovrebbero esistere. Più astratto, più strano, più bello da vedere e più difficile.
- L'OCCHIO NEL CIELO ti legge la mente. È la presenza che cresce lungo tutta la campagna: all'inizio una frase fuori posto, alla fine ti anticipa, ti commenta, finge i tuoi input, sporca l'HUD, completa le righe del codec prima di chi parla. Il giocatore deve sentirsi letto.
- Colpi di scena (da rifinire a tuo gusto): la guerra è truccata, Edward finanzia entrambi i lati, il soldato mandato prima di te è stato lasciato morire, il fanciullo sa che "domani qualcuno ucciderà Dio". Il finale si ferma sulla soglia: Edward sale da solo a uccidere Dio; il gioco non lo mostra.
- Personaggi e tono dal mondo del sito: `kaoss3d/fuori.js`, `kaoss3d/missioni.js` (Edward White, Edward Industries, Lucidus, le margherite, i robot impazziti, il fanciullo). Codec stile Metal Gear: ritratti in pixel, frequenze, chi ti guida e chi ti mente.

## Struttura (come era previsto fin dall'inizio)
- Hub: la nave della Edward. Computer di bordo coi CONTRATTI, ARMERIA (armi, tute, potenziamenti), CREDITI, e il codec per parlare con i contatti. Il modello c'è già in `godkiller-deicida` (nave, contratti, estrazione, negozio): rifallo bene, non copiarlo.
- Contratti in fila per fronte della guerra, con contratti secondari facoltativi per guadagnare. Ogni fronte ha più missioni e una BOSS FIGHT celeste a fine fronte, ognuna con meccaniche e arena proprie.
- POTERI che si sbloccano coi contratti e si potenziano coi crediti: stop del tempo, blink, danza macabra, sovraccarico (esistono già nel motore, tasti 1-4 e ruota sul telefono), più nuovi poteri legati ai nemici celesti se ne vale la pena.
- Missioni curate: ognuna con un'idea sua (infiltrazione, assedio, difesa, inseguimento, arena a ondate, boss), non cinque mappe uguali con carte e cancelli. Stealth e caos devono convivere: se ti vedono suona l'allarme, i rinforzi arrivano, ti nascondi e l'allarme cala.
- Il gore del sito: sangue, smembramenti, decapitazioni; sui celesti il "sangue" è luce, oro, frammenti, cenere.

## ESTETICA (come appare: cosa si vede da fermo)
Questa sezione è solo l'aspetto: forme, colori, materiali, disegno. Il movimento sta nella sezione dopo.
- Linguaggio visivo: dall'alto, scuro, sporco, industriale e sacro insieme. Cemento, lamiera, tubi, neon freddi, sangue vero sulle superfici. Il sacro entra a piccole dosi (candele, vetrate, ostie, margherite) e poi prende il sopravvento.
- Ogni fronte ha una sua palette e una sua luce, riconoscibile a colpo d'occhio:
  1. preti in fuga: stazione di confine, grigio-ruggine, luci sodio, neon che sfarfallano, ombre lunghe;
  2. il culto: macelli e celle, rosso carne, bianco ospedale, petali, candele, vetri sporchi;
  3. la flotta: lamiera bianca e oro, luce fredda di ponte di comando, schermi, lettere sacre incise sulle navi;
  4. i cori celesti: oro, osso, vetro, luce con una forma, architetture impossibili, geometrie, vetrate che sono occhi;
  5. oltre il cielo: quasi niente di fisico, bianco accecante e nero, occhi ovunque, il pavimento che smette di essere pavimento.
- Nemici: silhouette leggibilissime anche piccoli, una forma e un colore che dicono subito cosa fa (sparatore, mischia, carica, evocatore). Dal fronte 1 al 5 passano da persone a forme astratte: stessa leggibilità, sempre più strane. Disegnali bene (vettoriali, curati, con dettagli: occhi, ali di luce, anelli, simboli), niente rettangoli colorati.
- Boss: grandi, ognuno con un disegno memorabile e unico, che si capisce da lontano. L'Arcangelo dell'Occhio è l'apice: deve fare impressione da fermo.
- Il sangue dei celesti: luce, oro, cenere, frammenti di vetro; i corpi restano sul pavimento come macchie e rilievi (decalcomanie che si accumulano).
- Interfaccia: sobria, da terminale militare. Tipografia monospazio, bordi sottili, verde fosforo per il codec, rosso per l'allarme, oro per i celesti. Ritratti del codec in pixel, riconoscibili uno per uno. HUD che non copre il gioco, icone chiare per i poteri.
- L'Occhio ha un'identità visiva precisa (iride, raggi, palpebra) e lo stesso disegno compare ovunque: ritratto, fondali, HUD, boss finale.
- Schermate (titolo, nave, armeria, contratto, morte, fine): ognuna composta e curata, come una locandina; mai pannelli generici.

## ANIMAZIONE (come si muove: cosa cambia nel tempo)
Qui è solo il movimento e il feedback, non l'aspetto.
- Corpo e combattimento: camminata e scatto con peso, rinculo e fiamma dello sparo, colpo del coltello con arco e scia, impatti con scintille, scosse dello schermo proporzionate al colpo, un attimo di "hit stop" quando colpisci forte, nemici che reagiscono (barcollano, cadono, vengono respinti), esecuzioni con una animazione propria.
- Morte e gore: smembramenti con pezzi che volano, rimbalzano e lasciano scie; i celesti si sfaldano, si dissolvono in luce, esplodono in frammenti.
- Nemici: ogni tipo ha un modo di muoversi diverso, e si legge dalla animazione prima che dal testo. Gli attacchi sono sempre telegrafati (carica visibile, bagliore, rumore) così il giocatore può reagire. Gli astratti fluttuano, ruotano, si dividono, spariscono e riappaiono, pulsano a tempo.
- Boss: entrata in scena, fasi che cambiano il movimento e l'arena, trasformazioni, attacchi con una preparazione chiara, una morte che dura e che si ricorda.
- Poteri: ognuno con il suo effetto in movimento (il tempo che si ferma con i colori che si spengono, il blink con lo strappo e la scia, la danza con i nemici che si muovono a ritmo, il sovraccarico con la carica e l'onda).
- Luci e mondo: neon che sfarfallano, fumo e polvere, luci che reagiscono agli spari e alle esplosioni, muri che si rompono, porte che cedono, cancelli che si aprono, ascensori che scendono, allarme che pulsa.
- L'Occhio: movimento lento e inquietante che aumenta con i contratti (segue il giocatore con lo sguardo, ammicca, si apre, sporca lo schermo con glitch, finge input).
- Interfaccia: transizioni tra schermate, comparsa dei testi a macchina nel codec con il suono, il banner del contratto che entra, le barre che si riempiono, i crediti che scorrono, il passaggio dal fronte al fronte con un salto di tono (tagli, flash, dissolvenze), mai un cambio brusco senza nulla.
- Tutto deve restare fluido su telefono: se pesa, riduci gli effetti, non il gioco.

## Qualità richiesta (il punto più importante)
- Si deve sentire "fatto con cura": animazioni, feedback dei colpi, scosse, luci, suoni (`src/core/audio.js`), musica, glitch, transizioni, schermate di contratto e di fine missione. Ogni dettaglio di HUD e menu curato e leggibile.
- Difficoltà tarata e giocabile: ogni boss leggibile (telegrafi, finestre di attacco), punti di ripartenza sensati, mai ingiusto.
- Il codec non ruba il ritmo: breve, saltabile, con scene che contano.
- PC e telefono: comandi touch (`comandi-touch.js`, orizzontale), HUD che non copre il gioco.
- Nessun errore in console, nessun testo vecchio rimasto, salvataggi che non si rompono tra una versione e l'altra (cambia la chiave di salvataggio se cambi la struttura).

## Cosa c'è già (punto di partenza, riusa o butta)
- `godkiller-fornace/fornace.html` (NON chiamarla `index.html`: `kaoss3d/cabinato.js` chiude il cabinato se l'indirizzo finisce in `index.html`). Motore di GODKILLER II in `godkiller-fornace/src/` (luci, nebbia, coni di vista, muri distruttibili, esecuzioni, boss) + `src/campagna/` (mappe, livello, storia, codec, sangue, boss, oggetti) + `src/main.js`.
- Ultimo stato: la storia è già stata riscritta in chiave "guerra alla flotta di Dio" (5 contratti, banner di contratto, paga, poteri sbloccati dai boss, frasi dell'Occhio, ritratto dell'Occhio nel codec), ma NON è stata provata dopo le ultime modifiche: controlla subito che parta e giri senza errori. Mancano hub e armeria, i nemici celesti, boss nuovi.
- Collegamenti già fatti e provati: cabinato nel bunker (`kaoss3d/bunker.js`, messaggio `'gk-fornace-exit'`, Esc una volta pausa, due uscita) e cabinet del ministero (`museo/ministero.js`, `museo/cosmo.js`, `fornace.html?fs=1&da=museo`). Tienili.
- Esc dentro l'iframe del cabinato non arriva alla pagina sopra: l'uscita è un `postMessage`.

## Come lavori
- Test: preview "kaoss" (`.claude/launch.json`, la porta può cambiare). Il pannello di anteprima gira a ~1 fps: usa `GK.main.avanza(secondi)` per far correre il gioco, e prova tutta la campagna per davvero (non solo le prime missioni). Pagina diretta `/godkiller-fornace/fornace.html`, dal 3D `radio-kaoss.html?stanza=bunker&auto`, dal museo `museo.html?stanza=ministero`.
- Node e Python non sono installati; per modifiche di testo meccaniche usa perl con attenzione agli apici, o gli Edit.
- A fine lavoro riassumi in italiano cosa hai fatto, cosa hai provato e cosa no. Poi CHIEDI: cancello le versioni vecchie? faccio il commit?
