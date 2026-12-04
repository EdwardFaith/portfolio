# MEGA PROMPT — Lucidus e il mondo fuori, da finire per davvero

Incolla tutto quello che c'è sotto la riga in una sessione nuova, aperta sulla cartella
`C:\Users\Emanuele Baccigalupi\Desktop\github\portfolio\kaoss3d`.

---

Sei al lavoro sul mio sito 3D (three.js 0.160, moduli ES, niente build). Devi trasformare i due giochi, **Lucidus** (`gioco2.js`) e il **mondo fuori** (`fuori.js`, `mondo.js`, `missioni.js`, `guerra.js`, `mischia.js`, `citta.js`), da "belli da vedere" a **giochi veri, completi e divertenti**: graficamente curati, con animazioni, peso e sorprese. Hai libertà creativa: improvvisa, aggiungi idee tue se migliorano il gioco, ma senza snaturare lo stile (horror liminale, ironico, scritte in italiano minuscolo, luce che vuol dire vita).

## Regole fisse (non si discutono)
- **Non fare commit.** Li faccio io.
- I messaggi finali a me sono **in italiano**.
- **Il telefono deve restare leggero**: le texture sono "cotte" (immagini pre-generate per stanza). **Non** creare nuove tele col registro `canvas()` di `../stanza/tex.js` (o `cv()` in `fuori.js`): sposterebbero l'ordine della cottura. Le tele nuove si fanno con `document.createElement('canvas')`. Se una cosa ha davvero bisogno del registro, fermati e chiedimelo: poi si ricuoce (la cottura è in `main.js`, cerca "cottura"). Controllo: `window.__texCache.ok` deve restare `true` e `window.__texCache.rotti` vuoto, in ogni stanza, su computer e su telefono (`kaoss3d/tex/desktop/` e `kaoss3d/tex/telefono/`).
- Geometrie condivise, materiali riusati, istanze (`InstancedMesh`) per le cose ripetute, niente luci nuove a pioggia (al massimo poche `PointLight` con distanza corta). Sul telefono meno particelle e meno ombre (`hi` / `telefono` già esistono nei moduli).
- **Telefono:** pochi tasti, fatti bene. Niente testi con tasti da tastiera sul telefono (c'è il flag `telefono` / `telefonoF` / `ctx.touch`). Ogni cosa nuova va provata anche a 375x812.
- Il menu **Esc** (`menu.js`) mette tutto in pausa, audio compreso. Le stanze aggiungono pagine con `ctx.menuZona[zona]` e si agganciano alla pausa con `ctx.alMenu.add(si => ...)`.
- Il corpo del giocatore (`corpo.js`) e le armi (`guerra.js`, `mischia.js`) già esistono: usali, non rifarli.

## Come lavorare (importante: la sessione è lunga)
1. Prima di scrivere codice **leggi** `PIANO-SITO-3D.md`, poi `gioco2.js`, `fuori.js`, `mondo.js`, `missioni.js`, `guerra.js`, `mischia.js`, `citta.js`, quanto basta per capire come sono fatti. Nel piano ci sono cose promesse e mai fatte: vanno fatte.
2. Lavora **a fasi** (sotto). Alla fine di ogni fase:
   - controlla la sintassi nel browser con `await import('/kaoss3d/FILE.js?chk=' + Date.now())` (su questa macchina non c'è node né python; **non** importare `main.js` così);
   - provala davvero nel pannello del browser: server già pronto su `http://localhost:8091/radio-kaoss.html?stanza=gioco2` (Lucidus) e `?stanza=fuori` (il mondo fuori). Se il server non risponde: `powershell -ExecutionPolicy Bypass -File server.ps1 -Port 8091 -NoOpen -Page sito.html` dalla cartella `portfolio`, in background;
   - scrivi in `PIANO-SITO-3D.md` cosa è fatto e cosa manca, così se la sessione finisce la prossima riparte da lì.
3. Agganci per le prove: `window.__kaoss` (`ctx`, `camera`, `viaggio`, `scene`), `window.__lucidus`, `window.__fuori`. Per spostarti: `__kaoss.viaggio.place([x, y, z], yaw, pitch)` con avanti = (-sin yaw, -cos yaw). Lucidus sta a Y = -520, fuori a Y = -420: le coordinate del mondo sono quelle locali più quell'offset.
4. Attenzione al pannello del browser: se è nascosto il gioco non gira (zero fotogrammi). Mostralo prima di provare. Io a volte ci clicco dentro: se lo stato cambia, ricontrolla.
5. **Salvataggi:** le prove sporcano `localStorage` (`kaoss/fuori-mondo`, `kaoss/lucidus-conto`, `kaoss/lucidus-record`). Prima di iniziare **copia** i valori attuali; alla fine **rimettili com'erano**.
6. Con PowerShell non fare sostituzioni multi-riga con array di stringhe (si perdono pezzi in silenzio): per i cambi su più righe usa lo strumento Edit.

---

## FASE 1 — Lucidus: tutto si rompe
In Lucidus **tutto deve essere distruttibile**: muri (già in parte), scaffali, banconi, frigoriferi, casse, carrelli, televisori, lampade, porte, i mobili di ogni stanza. **Tranne** l'uomo lanterna (quello che vende le armi) e il suo bancone.
- Ogni mobile ha vita e materiale (legno, metallo, vetro, carne nelle stanze profonde). Colpi, esplosioni, la mazza e il bruto li rovinano a stadi: crepe/ammaccature, poi si spacca in **pezzi che volano con fisica semplice** (rimbalzano, rotolano, restano a terra un po' e poi si dissolvono), polvere, scintille, schegge di vetro, merce che cade dagli scaffali.
- Si rompono anche i nemici contro i mobili (il bruto ci passa attraverso).
- Usa e allarga il sistema che già c'è per i muri (`colpisci`, `esplosione`, `colpoPavimento`, `celle`, `solido`): quando un mobile si rompe le collisioni e la navigazione dei nemici si aggiornano.
- Suoni diversi per materiale (il mix di `mix.js` già colora tutto).
- Prestazioni: pezzi da un pool riutilizzato, tetto massimo di detriti, meno sul telefono.

## FASE 2 — Lucidus: le difese perfette e la BASE che si allarga
- **Togli la "buca"** (la voragine come oggetto da piazzare/comprare): è brutta. Via dal negozio, dall'inventario e dai testi. Lascia la voragine solo se serve a qualcos'altro di interno.
- Le cose da mettere in giro (torrette, sacchi, mattoni, trappole, robot, generatore) sono belle ma vanno **perfezionate**:
  - anteprima fantasma verde/rossa prima di piazzare, che si allinea alla griglia e ai muri;
  - animazione di montaggio (si apre, si avvita, si accende) e di distruzione;
  - vita visibile quando ci guardi, ripara (tenendo premuto) con un effetto chiaro;
  - torrette che ruotano con inerzia, rinculo, bossoli, laser di mira sottile;
  - sul telefono: un tasto METTI chiaro e uno per scegliere cosa.
- **L'allargamento della base, il cuore della fase:**
  - la base è dove sta il generatore. Se compri e metti **un generatore in un'altra stanza**, quella stanza (e le celle vicine collegate) **diventa base anche lei**: luce calda, ronzio, un cavo luminoso che corre sul pavimento fino alla base principale, un confine visibile (strisce o luce a terra), il segno sulla mappa;
  - nelle zone base: le torrette prendono corrente, i nemici rallentano o soffrono la luce;
  - **robot sorveglianti** da comprare all'uomo lanterna: ognuno è assegnato a una zona base, la pattuglia, spara ai nemici che entrano, **raccoglie le lampade** dei nemici che uccide e **le porta a te** (torna, te le dà con un'animazione, numero che vola nell'HUD). Se la zona perde il generatore (lo rompono i nemici!) il robot si spegne finché non lo ripari;
  - i nemici ora **attaccano i generatori**: difendere le basi diventa il gioco. L'ondata decide quale base prendere di mira, con un avviso ("stanno andando al generatore del corridoio nord");
  - nel menu Esc (pagina di Lucidus) e sulla mappa: l'elenco delle basi, con lo stato di ognuna.
- Bilancia prezzi e ondate in modo che allargarsi sia necessario ma rischioso.

## FASE 3 — Lucidus: grafica, animazioni, sensazione
- Nemici: animazioni più ricche (camminata pesante, scatto, colpo subito con reazione direzionale, morte a pezzi con la lampadina che si spegne e sfrigola), più varietà nei modelli.
- Luce: le lampadine dei nemici illuminano davvero il pavimento intorno (luce finta: sprite a terra, non luci vere), sfarfallio quando sono feriti.
- Il direttore (il boss ogni 5 ondate): entrata più teatrale, con il muro che esplode, la camera che trema, la musica che cambia; animazione di carica e di colpo più leggibile.
- Feedback: hit marker, numeri di danno discreti, scossa della camera dosata (rispetta l'opzione "il passo muove la visuale").
- Ricontrolla il telefono: HUD pulito, niente sovrapposizioni.

## FASE 4 — Il mondo fuori: diventa un gioco
Il mondo fuori è bello ma **manca il gioco**. Da fare (vedi anche `PIANO-SITO-3D.md`):
- **L'occhio nel cielo:** spostalo **un po' più in alto**, in modo che si veda sempre, da ogni strada (prova da molti punti, anche dentro le vie strette e dalle fogne quando esci).
- **Niente muri invisibili:** dove vedi, puoi andare. Togli i blocchi invisibili; dove il mondo finisce mettici qualcosa di vero e visibile (macerie, una recinzione, il nulla che si sgretola, acqua) e spiegalo nel gioco. Ricontrolla ogni bordo della mappa e tutte le collisioni dei palazzi.
- **Si rompe tanto anche qui:** muri (soprattutto quelli dei cortili, le recinzioni, le porte, le insegne, i lampioni, le macchine, le vetrine) con pezzi che volano, polvere e buchi veri, attraverso cui si passa. Il lanciagranate e la mazza aprono passaggi. Dove rompere un muro lascerebbe vedere il vuoto, metti un interno.
- **Gli interni delle case:** devi poter entrare in tante case. Dentro sono **covi di hacker dei robot impazziti**: monitor accesi, cavi ovunque, server che ronzano, lattine, e **sui muri scritte impossibili** fatte dai robot (frasi che non si possono pensare, equazioni sbagliate, il nome di Edward ripetuto, la stessa frase in mille calligrafie). Le scritte le fai con tele `document.createElement('canvas')` generate una volta e riusate, non col registro. Interni generati con varianti da pochi pezzi, leggeri.
- **I banditi diventano robot impazziti:** rifai completamente l'estetica e il comportamento. Robot rotti, rattoppati, con schermi al posto della faccia che mostrano glitch o occhi disegnati; movimenti a scatti, si bloccano, parlano con voci sintetiche spezzate, scrivono sui muri, difendono i loro covi. Animazioni: camminata, corsa, colpo, scintille quando li colpisci, pezzi che si staccano, morte con lo schermo che si spegne.
- **La zona delle EDWARD INDUSTRIES va ripensata tutta.** Il boss c'è già (Edward, il gigante, in `missioni.js`): tienilo e rendilo più spettacolare, ma tutta la zona intorno va riprogettata come un posto vero da esplorare e conquistare. Fabbrica con interni, presse che battono, nastri trasportatori che portano roba, fornaci, uffici, magazzini, passerelle in alto, il covo del capo dei robot. Percorsi, segreti, ricompense, missioni che portano lì. Il boss deve sembrare il padrone di casa di quel posto, non un mostro messo in una piazza.
- **Le ondate di nemici, come un vero gioco a ondate:** nel mondo fuori i nemici (robot impazziti e margherite) arrivano **a ondate**, **sempre di più e sempre più forti**: avviso prima (sirena, scritta, direzione da cui arrivano sulla mappa e sul bordo dello schermo), musica che cambia, contatore dell'ondata nell'HUD, pausa fra un'ondata e l'altra per ricostruire e comprare, tipi nuovi che compaiono con le ondate, ogni tanto un'ondata speciale (solo corridori, notte senza luci, il boss che si sveglia). Ricompense alla fine di ogni ondata (teste di margherita). Il record si salva. Studia come funzionano le ondate in Lucidus (`nuovaOnda`, `fineOnda`, `spawna`, `daFare`/`fatti`/`uccisi`) e porta qui la stessa logica, adattata a un mondo aperto: i nemici nascono fuori dalla vista, dai bordi e dai covi, e puntano verso di te o verso le zone che hai liberato.
- **Le torrette (e tutto quello che si piazza) come in Lucidus:** adesso nel mondo fuori la torretta la prendi e la piazzi lì dove sei. Deve invece funzionare **come in Lucidus**: un inventario di cose da piazzare (torrette, sacchi, barriere, trappole, e quello che aggiungi), **B** (sul telefono un tasto COSTRUISCI) per scegliere cosa, **V** (sul telefono METTI) per piazzare, con l'**anteprima fantasma verde/rossa** davanti a te che segue lo sguardo, ruota, si appoggia al terreno e diventa rossa dove non si può; poi animazione di montaggio. Riprenderle (V due volte guardandole, come in Lucidus), ripararle, vederne la vita. Stesso stile e stessi tasti in tutti e due i giochi: chi impara in uno sa giocare nell'altro. Il negozio del robot vende queste cose nell'inventario.
- **La sorveglianza dei confini:** le zone liberate vanno tenute; i robot/le margherite provano a riprenderle dai bordi, tu (e le torrette/i robot alleati) le difendi. Sulla mappa si vede chi controlla cosa.
- **I boss:** arrivo spettacolare (annuncio, terremoto, luci che cambiano, la camera che li inquadra un attimo), animazioni vere (attacchi caricati e leggibili, punti deboli, fasi, rabbia sotto il 50%, morte lunga con il relitto). Vale per Edward (che c'è già) e per gli altri boss che aggiungi, per esempio come ondate speciali.
- Dentro il mondo fuori tutto si tiene: il negozio del robot, i lavori di `missioni.js`, le teste di margherita come moneta, i tombini. Le missioni nuove vanno nel tracker dell'HUD e nella pagina "lavori" del menu Esc.
- **I due giochi sono progetti separati** (il sito è un portfolio, un contenitore di progetti): non costruire sistemi che li legano (niente progressi, storie o monete in comune). Lo **sportello Lucidus** nel mondo fuori resta com'è: è un easter egg, una strizzata d'occhio, non un sistema. Non aggiungere altri collegamenti.

## FASE 4B — Funzioni di giocabilità (ognuno nel suo gioco, fatte bene)
Sono le cose che fanno sentire un gioco "vero" in mano. Falle con cura, provale a lungo, regola i numeri finché è piacevole.

**In tutti e due i giochi (ognuno per conto suo):**
- Movimento: scatto con una resistenza che si consuma e si ricarica (barra discreta), accovacciarsi, scivolata dalla corsa, sporgersi dagli angoli (Q/E), calcio che spinge nemici, porte e oggetti.
- Armi: mirino con la mira di precisione che stringe la visuale, rinculo con un andamento proprio per ogni arma, animazioni di ricarica vere, colpo corpo a corpo veloce con qualsiasi arma in mano, punti deboli visibili sui nemici.
- Oggetti fisici da raccogliere e lanciare (bottiglie, latte, sedie, pezzi di quello che rompi).
- Nemici che sentono: gli spari e la corsa li attirano, camminare piano e spegnere la torcia ti fa perdere. Ogni attacco nemico si annuncia prima (un gesto, un suono) così si può schivare.
- Ritmo: un piccolo rallentatore quando uccidi un boss, catene di uccisioni con un moltiplicatore di punti, schermata di fine partita con le statistiche.
- Difficoltà scelta all'inizio (facile, normale, incubo) e una prima ondata o un primo lavoro che insegnano i comandi giocando, senza muri di testo.
- Salvataggio e "continua": si riprende da dove si era (in Lucidus dall'inizio dell'ondata).

**Solo Lucidus:**
- Fra un'ondata e l'altra scegli un potenziamento fra tre a caso (più danno alla pistola, torrette più veloci, la torcia che acceca, una vita in più…): ogni partita diversa.
- Nemici "élite" con un modificatore visibile (corazzato, veloce, che esplode, che si divide).
- Spingere i mobili per barricare i passaggi; porte che si chiudono e si sfondano.
- La torcia ha una batteria: le lampade la ricaricano. Gestire la luce diventa una scelta.
- Seme del giorno: un labirinto uguale per tutti quel giorno, col suo record.

**Solo il mondo fuori:**
- Muoversi in verticale: arrampicarsi su sporgenze e cassonetti, aggrapparsi ai bordi, salire sui tetti, scendere dalle grondaie. Il mondo si gioca anche dall'alto.
- Pericoli dell'ambiente: bidoni che esplodono, cavi elettrici nelle pozzanghere, insegne che cadono. Usarli contro i nemici.
- Furtività: avvicinarsi alle spalle di un robot e spegnerlo in silenzio; coperture dietro cui ripararsi.
- Case con cose da trovare (casse, armadietti dei robot) e un banco per migliorare le armi con i pezzi raccolti (mirini, caricatori, canne).
- Eventi che succedono da soli mentre giri (un covo sotto attacco, un robot che scappa con qualcosa, un'insegna che chiama) e un livello di "allarme" che sale se fai troppo rumore.
- Ciclo giorno/notte che cambia i nemici e la luce.

## FASE 5 — Rifinitura e controllo finale
- Giro completo su computer (1280x760) e su telefono (375x812) di entrambi i giochi.
- Cottura delle texture intatta in ogni stanza (`__texCache.ok === true`, nessun `rotti`).
- Pausa del menu Esc che ferma anche le cose nuove (suoni, video, timer).
- Salvataggi di prova rimessi com'erano.
- Alla fine scrivimi in italiano: cosa hai fatto, cosa hai provato e come, cosa non sei riuscito a fare o a verificare, i file toccati. Niente commit.

## LAVORI DA SOLO, TUTTA LA NOTTE
Io dormo: non fermarti mai ad aspettare una mia risposta. Quando c'è una scelta, decidi tu la più sensata e scrivila in `PIANO-SITO-3D.md` con il motivo. Se una cosa si blocca (per esempio servirebbe il registro delle texture, o una prova non si può fare), annotala e passa alla successiva. Non cancellare file e non toccare niente fuori da `kaoss3d/` e `radio-kaoss.html`. Quando hai finito tutte le fasi, ricomincia da capo con un giro di miglioramenti (bug, rifiniture, prestazioni sul telefono) finché c'è tempo.

Improvvisa dove serve: se ti viene un'idea che rende tutto più giocoso, più spaventoso o più bello, falla e dimmela.
