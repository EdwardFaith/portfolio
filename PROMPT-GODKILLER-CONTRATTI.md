# PROMPT — GODKILLER: rifare la trama e la struttura (contratti, poteri, guerra celeste)

Lavori nel repo del portfolio di un artista (testi e commenti in italiano). L'utente scrive di fretta in italiano e vuole risultati curati.
Regole: fai solo quello che c'è qui. Prima di cancellare le versioni vecchie o i loro link CHIEDI. Non fare commit senza chiedere.

## Cosa esiste già (non ripartire da zero)
- `godkiller-fornace/fornace.html` + `godkiller-fornace/src/` — l'ultima versione, "GODKILLER — LA FORNACE". Motore preso da GODKILLER II (vista dall'alto, luci, nebbia, coni di vista, muri che si rompono, esecuzioni) + ritratti in pixel, CRT e glitch di GODKILLER I.
  - `src/campagna/`: `mappe.js` (DSL delle mappe a griglia), `livello.js`, `storia.js` (testi e scene del codec), `codec.js` (chiamate radio con ritratti), `sangue.js` (smembramenti, gore), `boss.js` (comportamenti dei boss), `oggetti.js` (oggetti, radar).
  - `src/main.js`: ciclo, campagna, HUD, pausa, morte e continua, comandi touch (`../comandi-touch.js`). `GK.main.avanza(sec)` fa correre il gioco senza aspettare i fotogrammi (serve nei test: il pannello di anteprima gira a ~1 fps).
  - I 4 POTERI CI SONO e funzionano: stop (ferma il tempo), blink (teletrasporto), danza, sovraccarico (`src/data/loadout.js`, `GK.combat.castPerk`, tasti 1-4, ruota sul telefono). Ora si sbloccano con le fiale; vanno legati ai contratti (vedi sotto).
- `godkiller-deicida/` (GODKILLER II, "Protocollo Deicida"): ha GIÀ la struttura giusta — la nave, il computer di bordo coi contratti, i crediti, l'armeria (armi, tute, poteri), il celebrante come bersaglio, il cerchio di estrazione. Riusa da qui la struttura hub → contratto → estrazione → negozio.
- `godkiller/` (GODKILLER I, pixel). `godkiller-avvio.js` (intro comune).
- Dove si lancia: il cabinato nel bunker del sito 3D (`kaoss3d/bunker.js`, url `godkiller-fornace/fornace.html`, uscita col messaggio `'gk-fornace-exit'`) e il cabinet del ministero della carne nel museo 2D (`museo/ministero.js`, `museo/cosmo.js openGodkiller` → `fornace.html?fs=1&da=museo`). Questi collegamenti vanno tenuti.
- ATTENZIONE: la pagina del gioco NON deve chiamarsi `index.html` — `kaoss3d/cabinato.js` chiude il cabinato se l'indirizzo dentro finisce in `index.html`.

## Cosa è sbagliato nella versione attuale
La trama della Fornace è sbagliata: è ambientata DOPO che Edward White ha ucciso Dio (infiltrazione nella fabbrica, il Direttore che è Edward, i giganti). Va rifatta. Tieni il motore, il codec, il gore, i boss come tecnica; cambia storia, struttura e nemici.

## La trama giusta
- È PRIMA che Edward White uccida Dio. È la spedizione/guerra contro Dio.
- Sei un soldato a contratto della Edward Industries. Combatti contro la FLOTTA DI DIO.
- All'inizio la caccia è ai PRETI scappati per la galassia: cappellani, inquisitori, celebranti, culti nascosti su stazioni e pianeti di confine.
- Più vai avanti più la guerra si intensifica: dai preti umani si passa ai soldati della flotta, poi a esseri sempre più strani, celesti e astratti (angeli geometrici, cori, ruote di occhi, luce che ha una forma, cose che non dovrebbero esistere).
- C'è L'OCCHIO NEL CIELO: ti guarda, LEGGE LA TUA MENTE. Più vai avanti più è presente: commenta quello che fai, anticipa le tue mosse, mette nel codec frasi che non ha detto nessuno, distorce schermo e HUD. È una presenza che cresce lungo tutta la campagna, fino alla fine.
- Il finale porta verso il momento in cui Edward uccide Dio (non deve accadere prima).
- Prendi il tono e i personaggi del mondo del sito dalle frasi in `kaoss3d/fuori.js` e `kaoss3d/missioni.js` (Edward White, Edward Industries, Lucidus, le margherite, i robot impazziti, il fanciullo), ma la linea temporale è quella qui sopra.

## Struttura di gioco
- MISSIONI A CONTRATTO, come era previsto: hub sulla nave → computer di bordo → scegli il contratto → missione → estrazione → crediti → armeria. Riusa lo schema di `godkiller-deicida`.
- I contratti sono in fila per "fronte" della guerra (es. 1. i preti in fuga, 2. le stazioni del culto, 3. la flotta, 4. i cori celesti, 5. oltre il cielo / l'Occhio). Ogni fronte ha più contratti e finisce con una BOSS FIGHT celeste, ognuno con meccaniche sue.
- I POTERI si SBLOCCANO con i contratti (e si potenziano con i crediti all'armeria): stop, blink, danza, sovraccarico, ed eventualmente nuovi poteri legati ai nemici celesti.
- I nemici cambiano di fronte in fronte: prima umani (preti, guardie), poi sempre più strani e astratti, con modi diversi di muoversi e attaccare (non solo "uno che spara"). Disegni nuovi in `src/render/actors.js` / `src/campagna/boss.js`.
- Il codec resta: chi ti manda i contratti (la Edward Industries), e l'Occhio che si intromette sempre di più.
- Resta ultra-violento (stile del sito: sangue, smembramento); sui nemici celesti il "sangue" può essere luce, oro, frammenti.

## Cosa deve funzionare alla fine
- Parte dal cabinato del bunker e dal cabinet del ministero; si esce con Esc due volte o «esci ✕» (cabinato) / la freccia (museo).
- Va su PC e telefono (comandi touch, orizzontale).
- La trama e i contratti si giocano dall'inizio alla fine; nessun errore in console; provato nel browser (preview "kaoss" da `.claude/launch.json`, `GK.main.avanza` per i test).
- Salvataggio: chiave nuova (non riusare `godkiller-fornace-v1` se la struttura cambia).
- Alla fine chiedi all'utente se cancellare `godkiller/`, `godkiller-deicida/`, `godkiller-avvio.js` e i file della campagna vecchia. Non fare commit senza chiedere.
