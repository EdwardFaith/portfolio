# Emanuele Baccigalupi — Net Art & Il Museo Interattivo

Un progetto artistico multimediale interattivo che fonde teatro, narrativa noir/surreale, archivi visivi e un'esperienza videoludica retro-cinematografica su web.

---

## 🏛️ Struttura dell'Esperienza

0. **liminal.exe (`index.html` + `liminal/avvio.js`)**
   - La prima pagina è il computer: accensione, login (un click) e la scelta
     fra sito classico (`sito.html`), sito 2D (`museo.html`), sito desktop
     (`desktop/index.html`) e sito 3D (in lavorazione → `radio-kaoss.html`).
   - LA PAGINA DELLE SCELTE (`liminal/viaggio.js`): l'occhio, la descrizione, il corridoio coi quattro siti, uno alla
     volta. Niente fila di bottoni: chi ha fretta apre la sfera rossa del menu (`menu-rosso.js`), in alto a destra, che
     finché si sceglie si vede sempre. Vedi «liminal.exe: l'occhio, la descrizione, il corridoio» più sotto.
   - Il tasto del suono sta nella testata, accanto alla sfera; in basso a sinistra compare solo nella storia.
   - Dietro la pagina c'è l'inferno (`liminal/inferno.js`): se stai fermo quindici secondi la camera si allontana, e la
     pagina è un monitor su una scrivania. Lì non c'è niente da leggere: si guarda, e con un tocco si torna.
   - L'inchiostro di codice: da dietro lo schermo (non dall'occhio, non è attaccato a niente)
     scendono pochi fili sottili di codice nero, lenti, fino in fondo alla pagina; simboli neri
     con appena un orlo grigio, dietro a tutto (lo schermo li copre, le scritte e le porte ci
     stanno sopra). In fondo alla pagina il codice si raccoglie in una piccola sagoma impiccata,
     nera anche lei, che cala con uno strattone e dondola; dopo un po' il filo si svuota
     dall'alto e la sagoma si sfalda (`inchiostro()` in `liminal/avvio.js`).
   - La musica di sottofondo («Grubbed Host») parte al clic su «Accedi», non dopo l'animazione.
   - Pesa ~30 KB: le pagine pesanti si caricano solo quando si sceglie, una alla volta.
     `index.html?riavvio` rifà l'accensione; nella stessa visita si va dritti alla scelta.
   - La scelta è una pagina che scorre: oltre il corridoio coi quattro siti il
     programma si guasta (finestre d'errore che si moltiplicano, scie del
     cursore, «8 porte su 7»), poi la storia in loop, e in fondo la diagnostica,
     il corridoio che si allunga («Chiudi gli occhi, ED.») e il crollo. Risalendo torna calmo.
   - La storia (`liminal/storia.js`), sotto i quattro siti: le bozze 05-09 di EB
     ridisegnate coi caratteri, solo immagine (nessuna scritta). 05 il ragno risale
     verso il cielo contro lo scorrimento; 06 la sagoma nera prende un coniglio nel
     tunnel del bosco; 07 il coniglio prende il volo; 08 la tela si tesse e il ragno
     lo prende; 09 il loop eterno (sagoma, coniglio, volo, ragno). Ogni scena sta
     ferma e va avanti con lo scorrimento. Le figure sono disegnate in una maschera
     a caselle con luci e ombre e riscritte con segni dal più leggero (.) al più
     pieno (@); il verde del terminale si macchia di rosso col guasto, le righe si
     strappano. Fra una scena e l'altra c'è una transizione, più spazio e un passaggio:
     l'occhio (si apre, piange rosso, ci si cade nella pupilla), la bocca (si apre,
     il coniglio ci cade dentro), l'occhio verde le cui ciglia diventano la tela, la
     porta (si apre, la luce esce, ci si entra). Le finestre d'errore sono poche
     (al massimo 4, sul telefono 2; nella storia 1, sul telefono nessuna) e il
     rumore è basso. La pagina non finisce: dopo la 09 c'è di nuovo l'occhio, e dal
     nero della sua pupilla si torna al primo occhio e alla 06, senza che si veda il
     salto: si scende all'infinito. Ogni giro è più guasto (più rosso, più strappi,
     un'ala fantasma in più, il disegno si mangia). Dopo tre giri il loop si apre:
     sotto tutto c'è la diagnostica, che si scrive scendendo fino a «Chiudi gli
     occhi, ED.», e poi il corridoio con le frasi del libro (che comincia proprio
     con «Chiudi gli occhi, ED.»); entrambi spostati dall'inizio in fondo. In fondo
     al corridoio liminal.exe crolla; sotto c'è ancora nero («segnale perso», niente
     popup né guasto), e in fondo il nastro si riavvolge (◀◀ REW, come la coda del
     sito classico) e si torna all'occhio, in cima. «Torna all'hub» dal sito classico
     riporta anche lui all'occhio, non alle porte. Sopra, il bagliore
     del fosforo (una copia sfocata), le scie che sfumano, la vignetta, il lontano
     in blu-verde freddo (nebulosa, bosco riflesso, luna grande, vortice) che si
     sposta appena col mouse.
   - La radio (`museo/radio.js`) riprende da sola solo dopo un cambio di pagina
     appena fatto (meno di 2 minuti); nel sito classico (`data-no-ripresa`) mai:
     la musica parte solo se la accendi tu.

1. **Portfolio Principale (`sito.html`)**
   - Il sito-portfolio dell'artista (il "sito classico").
   - **Canzoni & Audio**: le diciannove canzoni di Radio Kaoss sono una fila sola
     (`radioRow`, dentro `sito.html`). Play e pausa fermano il pezzo dov'è — `src`
     non si riassegna e `currentTime` resta quello — e quando una finisce parte la
     successiva; dopo l'ultima si ricomincia dalla prima, senza fermarsi.
   - **Gli spot nella fila**: ogni quattro canzoni passa una pubblicità (`adFiles`,
     stesso `radioRow`): sono le cartelle `pub-*` di `RadioKaoSs/`, con il loro
     `audio.MP3` e la loro immagine. Cinque spot per giro, poi si riparte.
2. **Il Museo Interattivo (`gioco.html` / `museo.html`)**
   - Un museo esplorabile a scorrimento laterale in stile CRT retro-tecnologico.
   - Personaggi parlanti (NPC) con estetica cinematografica, schermi catodici in bianco e nero ed effetti scanline:
     - **Il Pinguino del Bar** (hub iniziale e intervista)
     - **Il Bambino Pagliaccio** (sezione tendone / biografia)
     - **La Donna alla Scrivania** (ufficio dismesso "chi sono")
     - **La Donna che Fuma** (stanza contatti davanti alla tv)
     - **L'Omino del Lavoro** (archivio materiali e catalogo video)
     - **La Bancarella dei CD** (Radio Kaoss)
     - **Il Computer Terminale** (Memorie del Cosmo)
     - **Il Ragno delle Piste** (stanza Codice)
     - **Te Lo Inculco Io / Uomo col Cilindro** (stanza Illustrazioni)
     - **La Bigliettaia** (stanza Visual & AI)
     - **La Lumaca del Bar** (sezione Zona Larga)
3. **Mondo del Foglio (dentro Radio Kaoss)**
   - Un gioco platform surreale nascosto dietro una fessura/porta.
   - Meccanica di sopravvivenza con il Ragno che ti insegue cella per cella sulla mappa:
     - Le **pagine** fungono da batteria per la visibilità della mappa e la protezione nei nascondigli (2 secondi a pagina accumulabili).
     - Se ti nascondi prima che il ragno entri e hai pagine attive, lui entra, non ti vede, attraversa la stanza ed esce nell'altra.
     - **Competizione per i nascondigli**: se ti nascondi prima tu, il nascondiglio è tuo! Gli NPC (le bozze) non possono entrare, restano chiusi fuori nel panico e il ragno li divora.
     - **Pagine rilasciate**: quando un NPC viene mangiato scompare e lascia cadere sul posto una **pagina strappata** (+2 secondi di carica mappa/batteria) che puoi raccogliere!
     - **Se le pagine finiscono**: il nascondiglio NON ti protegge più! Sullo schermo compare l'allarme rosso `LE PAGINE SONO FINITE: LUI TI VEDE!` e il ragno sa esattamente dove sei e ti raggiunge all'istante ovunque tu sia nascosto.

---

## 🎭 Il teatro d'ombre meccanico (sito classico)

Il sito classico (`sito.html`) ha intorno un teatro d'ombre fatto con le stesse cose
della disco del museo (`museo/disco.js`): i testi, i link e le sezioni sono quelli
di sempre, cambia la scena intorno. Nero, grigi, il rosso del sito.

- **Il popolo delle ombre**: sagome nere, alte, senza faccia, nel loro bagliore rosso,
  ognuna con la sua faccenda. Chi passa di fretta col cappello e la valigia, chi sta
  fermo e saluta, chi porta a spasso la lumaca, il signore col cilindro, la coppia
  mano nella mano, chi legge il giornale, chi dorme sul bordo, l'uomo senza testa che
  se la porta sotto il braccio, chi trascina un sacco (che ogni tanto si muove), la
  carrozzina con dentro qualcosa che apre gli occhi, l'ombrello, i ragni, il coniglio,
  il pinguino. **Si mangiano tra loro**: a volte, quando due si incrociano sullo stesso
  bordo, uno si ferma, la testa gli si gonfia e si apre una bocca rossa coi denti;
  l'altro si dimena, viene tirato su e sparisce dentro. Chi ha mangiato riparte lento,
  con la pancia piena; chi è stato mangiato ricompare più tardi da un'altra parte.
  E c'è la scena di quello grande che mangia quello piccolo. Vivono sui bordi (in cima alle sezioni,
  sopra i tasti dell'intro, sulle assi del Codice, sopra l'archivio delle illustrazioni,
  sul monitor di Zona Larga), mai sopra il testo. Se ti avvicini col mouse o col dito
  si fermano a guardarti; se resti lì troppo, spariscono e ricompaiono altrove.
  Chi va dove si decide in `sito/app.jsx` (`POPOLO`, `CAST_SOGLIE`, `<Corsia cast={...}>`).
- **I carri armati**: ogni tanto, su una soglia che si vede, arrivano due carri neri e
  si sparano; uno viene colpito e brucia. Chi è lì vicino si ferma a guardare.
- **I ragni** salgono e scendono sui cavi ai lati, e scendono sul filo nei margini
  delle sezioni.
- **Il tocco**: tocchi una cosa e il nastro s'inceppa, rosso e blu per un attimo; una
  riga di tracking passa dove hai toccato. Ogni tanto una banda lenta scorre su tutto
  lo schermo, come una cassetta vecchia.
- **La home è una sala di schermi**: un muro di tubi catodici nudi, incassati nel
  buio come in una sala di regia abbandonata (niente mobili, niente manopole). Il tubo
  grande in mezzo trasmette il video; tutti gli altri trasmettono la stessa cosa, ognuno
  col suo fosforo stanco (uno più freddo, uno che tira al rosso, uno che perde il quadro),
  e cambiano canale insieme, a cascata, con un lampo di neve. Davanti, poche sagome nere
  controluce, con la testa storta; una non guarda gli schermi: guarda te.
- **Gli intermezzi**: fra una sezione e l'altra c'è uno spazio lungo e buio dove, scorrendo,
  va avanti una scena di liminal.exe fatta di caratteri (lo stesso motore, `liminal/storia.js`,
  scaricato solo quando ti avvicini). Ce n'è una fra ogni sezione e l'altra, dalla home ai contatti:
  in fila, dalla 05 alla 13, raccontano la storia (la 10 è la lunga). Il motore si scarica
  solo a pagina caricata, così l'apertura resta leggera.
  La scena sta dietro la pagina, ferma come un fondale: la sezione sopra scorre via e la
  scopre sfumando dal buio, quella sotto arriva e la ricopre. Il bordo lo muove il browser
  (niente scatti); la storia segue lo scorrimento con un poco di inerzia, e sul computer
  si ridisegna sessanta volte al secondo.
  Quando la scena arriva è scomposta: strisce di codice sparse che scivolano di lato, con la
  frangia rossa del nastro, e si rimettono in fila dall'alto in basso finché l'immagine è intera;
  quando la sezione dopo la ricopre, si scompone di nuovo.
- **L'ordine**: Home, Chi sono (subito, all'inizio: a destra del QR la porta del Subconscio), Radio Kaoss, Memorie del Cosmo,
  Visual & AI, Codice, Illustrazioni, Materiali, Zona Larga, Contatti. Niente doppioni del menu: l'elenco dei lavori e i tasti
  Chi sono / Collaborazioni / Contatti non ci sono più; resta solo Subconscio, l'unica porta che il menu non ha.
- **Il Subconscio** (`subconscio/subconscio.html`) va sempre a schermo intero (al primo tocco) ed è leggero:
  ondeggiano e si dipingono solo i frammenti vicini allo schermo, le linee accese pulsano come un livello
  solo, e i fili fra i frammenti si calcolano con una griglia invece che confrontando tutto con tutto
  (all'apertura il telefono si bloccava per secondi). L'aspetto è lo stesso.
  Il menu ha lo stesso ordine,
  e il numero rosso sopra ogni titolo è lo stesso della voce nel menu.
- **Tutto fuso**: le sezioni non hanno più fondo né linee che le separano. Dietro a tutto il sito
  c'è la scena di liminal.exe, come un affresco vivo sotto un velo nero: dietro ai testi il velo è
  fitto e la scena resta a pezzi e lenta; negli intermezzi il velo si apre e la scena si ricompone.
  Le sezioni hanno solo un'ombra morbida dietro ai testi, che sfuma in alto e in basso nella scena.
- **La coda e il nastro che si riavvolge**: dopo i contatti, se continui a scendere, scorrono
  tutte le altre scene di liminal.exe (dalla 14 alla 26), una dopo l'altra. Finita l'ultima,
  compare la schermata VHS «◀◀ REW» con il numero del giro, il nastro si riavvolge e il sito
  ricomincia dalla cima. A ogni giro le scene sono un po' più guaste.
- **La discesa** (presa da liminal.exe): quando arrivi a una sezione, dall'alto scende un
  filo sottile di codice nero e in fondo cala una marionetta nera con uno strattone,
  dondola, apre gli occhi rossi, poi il filo si svuota e lei si sfalda. I titoli che
  arrivano da sotto scendono al loro posto. Solo CSS, avviato da `sito/teatro.js`.
- **Dal telefono il sito respira**: più spazio tra le sezioni e ai lati, righe più
  larghe, testo non giustificato, i cavi del palco da una parte sola.
- **Il menu è un sipario**: tocchi la sfera (che ha un ragnetto appeso sotto) e cala
  un sipario nero con l'orlo rosso. Dentro c'è la scaletta dello spettacolo: le
  sezioni come numeri di scena, in corsivo come i titoli. Passi su una voce e una
  sagoma l'attraversa; dove sei adesso, una sagoma ferma ti guarda. In alto
  «← torna all'hub», che riporta dritto alle porte di liminal.exe, e un piccolo altoparlante che
  ferma e riaccende la musica di sottofondo (la scelta resta, ed è la stessa di «suono» in liminal.exe); dietro una ruota
  grande con un occhio nel mozzo, in fondo le sagome che passano. Si chiude con ✕ o Esc.
- **La manovella in ogni sezione**: archivio Radio KaOsS, il **corto sperimentale** di
  Memorie del Cosmo (proiettato: la coda di pellicola che conta alla rovescia, e sotto
  la platea di teste nere), tutti i visual, gli altri livelli del Codice, il resto
  dell'archivio illustrazioni, il computer di Zona Larga, gli sponsor dal pozzo, le
  mostre nella Bio.
- **Gli occhi nel muro** si aprono e si richiudono nel vuoto in cima alle sezioni;
  **le braccia nere** scendono piano dal bordo e risalgono.
- **Guardano**: ogni mezzo minuto circa, per un attimo, tutto si ferma, tutte le
  sagome si girano, gli occhi si aprono, le braccia scendono e il nastro si strappa.
- **Ai lati**, due cavi con carrucole; per contrappeso una gabbia con dentro un
  occhio, che guarda dove scorri. In fondo alla pagina la gabbia tocca terra.
- **La manovella** allarga le sezioni senza cambiare pagina (l'elenco è sopra). Il
  contenuto arriva sporco, come un nastro che parte.
- **Memorie del Cosmo**: il nastro rovinato (griglia, banda che scorre), il terminale
  rosso di B-E-P-E che ogni tanto si guasta, l'astrolabio con un occhio in mezzo,
  il titolo che si sdoppia rosso e blu, la scala con la sagoma che sale.
- **Visual & AI**: la cinepresa con due operatori senza faccia e il fascio freddo;
  **la Bio**: il filo a piombo e la sagoma seduta sulla barretta rossa; **il fondo**:
  la sagoma con la lanterna rossa che ti dà le spalle e si gira quando arrivi.

Dove sta: i pezzi di scena sono componenti React in `sito/app.jsx` (cerca
«IL TEATRO D'OMBRE MECCANICO»), lo stile in `sito/teatro.css`, il movimento in
`sito/teatro.js` (`Teatro.guardano()` dalla console fa partire lo sguardo subito).
Tutto è `aria-hidden` e `pointer-events: none`, tranne la manovella e «risali».
Con «riduci movimento» attivo niente cammina e niente si strappa.
Dopo una modifica a `sito/app.jsx`: `node tools/build-sito.mjs`. Se c'è Tailwind 3
(`npm i -g tailwindcss@3`) riscrive anche `sito/stile.css`, le classi Tailwind già pronte:
va rifatto quando in `sito/app.jsx` si usano classi Tailwind nuove.

**Il sito classico è leggero** (al primo caricamento da ~5 MB a meno di 1 MB):
- niente Tailwind dal CDN che componeva lo stile nel telefono a ogni visita: `sito/stile.css`, 30 KB;
- niente lucide (520 KB di icone che il sito non usava);
- il fumo della home è `giff-presentazione/bg.webp` (350 KB, in grigio) invece della gif da 2,8 MB
  (la gif resta per il museo e le altre pagine);
- React parte in `defer`: la pagina non lo aspetta per cominciare;
- la musica di sottofondo si scarica solo quando parte davvero;
- le scene degli intermezzi (`liminal/storia.js`) e il QR si caricano solo quando ti avvicini.
- le scene non ridisegnano mentre leggi: fra un intermezzo e l'altro il quadro resta fermo sotto il velo;
  quando sei fermo dentro un intermezzo respirano più lente; sul telefono niente bagliore sfocato,
  caratteri un po' più grandi e risoluzione 1. Le misure della pagina si prendono di rado, non a ogni fotogramma.
- le animazioni delle sezioni lontane dallo schermo e del menu chiuso sono ferme; il menu calcola dove sei
  al massimo una volta per fotogramma.
Mentre si prepara, come nel Subconscio, c'è la schermata di caricamento: il buio, un occhio
rosso che si apre, «il sipario si alza» (al massimo 4 secondi, poi sfuma).

## 🎨 Personalizzazione Immagini Personaggi (`immagini/personaggi/`)

Puoi sostituire in qualunque momento le immagini dei personaggi del Museo inserendo semplicemente i tuoi file con lo stesso nome nella cartella `immagini/personaggi/`:

- `pinguino.png` — Il Pinguino Barista (hub del museo)
- `clown.png` — Il Bambino Pagliaccio (sezione tendone / biografia)
- `donna_scrivania.png` — La Donna alla Scrivania (ufficio dismesso "chi sono")
- `donna_fuma.png` — La Donna che Fuma (stanza contatti davanti alla tv)
- `guida.png` — L'Omino del Lavoro (archivio materiali)
- `coniglio.png` — La Bancarella dei CD (Radio Kaoss)
- `robot.png` — Il Computer Terminale (Memorie del Cosmo)
- `ragno.png` — Il Ragno delle Piste (stanza Codice)
- `cilindro.png` — Uomo col Cilindro (stanza Illustrazioni)
- `bigliettaia.png` — La Bigliettaia dietro al vetro (stanza Visual & AI)
- `lumaca.png` — La Lumaca Barista (sezione Zona Larga)

> **Nota:** Le immagini vengono visualizzate automaticamente in bianco e nero noir all'interno di cornici stile monitor CRT con linee di scansione (scanlines) e fosfori retro.

---

> **Le terre (`terre/`) sono state tolte dal sito.** Era il vecchio mondo esterno:
> ora fuori dal museo c'è solo il pianeta (`pianeta/`), e la porta 02 della
> soffitta porta lì. Dove queste pagine parlano ancora delle terre, raccontano
> com'era; i file restano nella storia di git.

## 🚀 Come Avviare in Locale

### Metodo 1: Doppio click su Windows
Fai doppio click su **`AVVIA.bat`**. Avvierà automaticamente il server locale Node.js (o Python) e aprirà il browser.

### Metodo 2: Tramite terminale Node.js
```bash
node serve.js
```
Poi apri il browser all'indirizzo [http://127.0.0.1:8080/](http://127.0.0.1:8080/) oppure direttamente [http://127.0.0.1:8080/gioco.html](http://127.0.0.1:8080/gioco.html).

---

## ⌨️ Controlli

- **A / D** oppure **Frecce Sinistra / Destra**: Cammina
- **W / Spazio / Freccia Su**: Salta
- **Shift**: Corri
- **F** (o **X**, o il ✦ del dito): Colpisci con quello che hai in mano
- **R**: Cambia arma (fra quelle che hai trovato)
- **E**: Interagisci (parla con gli NPC, entra nelle porte, prendi le armi dai chiodi)
- **Esc**: Chiudi finestre di dialogo / terminali

### Dita o tastiera

Il museo e le stanze capiscono da soli con cosa stai giocando (`museo/device.js`
per il museo, le stesse regole dentro `spiaggia/game.js`):
conta il puntatore principale, non l'elenco di quello che lo schermo saprebbe
fare, così un portatile con lo schermo tattile resta un portatile.

- **Mouse e tastiera**: a schermo si legge «spazio», «E», «A / D»; la croce
  direzionale e il cerchio del dito non compaiono.
- **Solo dito**: le stesse righe diventano «◦» e in basso si accende la croce
  direzionale con il tasto «◦».
- Se il puntatore cambia sotto (tavoletta staccata dalla tastiera, mouse
  collegato a caldo, schermo ruotato) i comandi si aggiornano da soli.
- Nelle terre la croce del dito ha **sette** tasti, non cinque: sotto il
  pollice sinistro ◀ ▶ », sotto il destro ▲ e ◦, e nella seconda fila ✦ e
  ✎ (`terre/index.html`, `#tocco`). I due della seconda fila sono stati a
  lungo senza coordinate — `position: absolute` senza `top` né `bottom` li
  lasciava nell'angolo in alto a sinistra, uno sopra l'altro e sopra il
  simbolo del suono; adesso hanno la loro riga (`terre/style.css`).
- Il punto di domanda di Charles galleggia **sempre** in basso a destra
  (`museo/charles.css`): dove quell'angolo era già preso si è spostata
  l'altra cosa, non lui. Sulla spiaggia onirica il ritorno «◀ SOFFITTA» gli
  è finito sopra, e adesso sta di fianco, con la stessa base
  (`spiaggia/style.css`) — in alto non poteva andare, ci sono i pannelli
  della partita.
- La nuvoletta con cui Charles si fa vivo («se hai bisogno sono qui.»)
  compare **solo nell'hub** e **solo la prima volta**: la chiave `nudge` in
  `museo.charles.v2` se lo ricorda, e non compare nelle terre né nelle altre
  sezioni. Non è più un timer: non sparisce da sola dopo dodici secondi,
  resta lì finché non la si preme (e premendola si apre Charles). Prima
  arrivava venti secondi dopo l'apertura di qualunque pagina, e se ne andava
  proprio mentre la si stava per premere.

### La porta 02 della soffitta (l'ultima partita)

La seconda porta della soffitta non ha una stanza dietro e non ha una pagina
sua: **apre il pannello dell'ultima partita** (`openSalvataggi` in
`museo/soffitta.js`). Nel pannello c'è una riga sola, **il pianeta**, con il
giorno e la `x` in cui lo si è lasciato (letti dal salvataggio del pianeta,
`localStorage` `pianeta:v1`). `RIPRENDI` porta lì:

```
pianeta/index.html                  si riprende da dove si era
pianeta/index.html?da=stazione      se il pianeta non è mai stato salvato
```

I vecchi collegamenti alle terre (la città e il bosco, coi segnalibri di
`MUSEO.STATO.checkpoint`) sono stati tolti dal pannello: le terre ci sono
ancora, ma da questa grata non si riprendono più.

Il pianeta si rigenera dal seme a ogni caricamento e poi rimette quello che si
è scavato e costruito: se nel frattempo una zona è stata ricostruita (la città,
la metro), `carica()` in `pianeta/gioco.js` rimette in piedi il coniglio sopra
il pieno, lì dov'era, così che `RIPRENDI` non lo lasci dentro un muro.

La porta si apre **sempre**, chiusa o no: il suo titolo è solo «Porta 02 🕷», e
nel pannello non c'è nessuna scritta di grata sigillata («APERTA»/«SIGILLATA»
resta solo per le altre due porte, nel pannello della serratura). Il segno che
la grata è stata aperta resta nel quaderno: le due porte col ragno — quella a
metà del bosco e quella in fondo alla città — chiamano
`MUSEO.STATO.sblocca("ragno")`, e la soffitta se ne accorge da sola, senza
ricaricare la pagina. E sono **la stessa porta**: stesso disegno
(`T.orrore.portaRagno`, in `terre/orrori.js`), **stessa misura** — in città la
porta sta su `posto(0.82)`, cioè `(0.40 + 0.82 · 0.90) · 0.94 = 1.070`, e nel
bosco `PORTA_S` è 1.07 per lo stesso motivo: prima era 1.26 e la porta del bosco
era un quinto più alta di quella in fondo alla strada —, stesso segnalibro («la
porta col ragno», a `6000`). Quella in fondo alla città è un'uscita: si apre e
si sale in soffitta. Quella del bosco **non è più un'uscita**: è il checkpoint
del ramo, si passa e il bosco continua (vedi la sezione qui sotto). Il giro
delle terre è `città → scalinata → apice → luce → bosco → porta → bosco →
fanciullo → hub`.

Il quaderno (`museo/stato.js`) resta quello che era — inchiostro, armi,
sblocchi, posti, segnalibri, in una chiave sola del `localStorage` — ma non ha
più una pagina sua: la vecchia `salvataggi/index.html` è stata tolta
(è in `cestino/salvataggi-quaderno/`).

### Il giro, la stazione, il treno

Il corridoio non è otto porte di fila: è un palindromo (`museo/world.js`,
costanti `HUB_*`). Il centro del livello è il pinguino, e da lì in **tutti e due
i versi** si incontra la stessa cosa nello stesso ordine:

```
pinguino · radio · scritta ESCI · porta I chi sono · II archivio ·
III radio kaoss · IV memorie del cosmo · botola segreta · V visual ai ·
VI sezione interattiva · VII illustrazioni · VIII zona larga ·
STAZIONE DELLA METROPOLITANA · e poi tutto al contrario, fino al pinguino
```

Il giro misura `HUB_LOOP`: chi esce da una parte rientra dall'altra. Ogni cosa
è disegnata due volte, la seconda specchiata (`hubMirror`), comprese radio,
scritta ESCI e botola: è per questo che i due versi si leggono uguali. Le
misure stanno in `scratch/_hub-geo.html`, che costruisce il giro, ci cammina
sopra in tutti e due i versi e controlla che l'ordine sia quello.

La stazione sta esattamente a metà del giro ed è **lunga 9.600 unità** (dieci
volte quella di prima): si attraversa a piedi in una quarantina di secondi.
`museo/metro.js` non la disegna tutta: calcola i moduli dalla larghezza
(`MODULO`) e dipinge solo il tratto davanti alla camera — piastrelle bianche
sporche, cartelli appesi, orologi a segmenti che glitchano (ognuno su un'ora
diversa), macchine dei biglietti, panche, cesti, e le sedie di plastica con le
sagome nere che respirano. Il buco nel muro non è una fessura: è la bocca di
una galleria, larga **760 e alta 470**, con gli archi che rientrano nel buio e
le rotaie che scappano al punto di fuga. Sta al centro esatto della banchina, e
il treno (700 per 360) si ferma dentro con trenta unità di margine per lato,
poggiato sulle rotaie con le ruote a contatto. Prima la bocca era larga 380: il
vagone ci finiva dentro tagliato ai lati, e sembrava un buco, perché lo era.
Davanti c'è il controllore: **E** e il treno arriva.

La stazione è una macchina a stati, e non ha altri stati:

| stato | cosa succede |
| --- | --- |
| `vuota` | la galleria è buia, le sagome respirano, il controllore aspetta |
| `arriva` | il treno entra nel buco e frena (3,4 s), scintille sui carrelli |
| `ferma` | le porte si aprono, la luce calda esce sulla banchina (26 s) |
| `parte` | il treno se ne va (3 s), e si torna a `vuota` |

**Il vagone ha le luci accese, e sono le luci a dire dove si sale.** Quando i
battenti si aprono, i due finestrini dietro la porta si accendono di giallo —
dentro si vedono due schienali verdi e una testa che non si volta —, la lamiera
intorno alla porta prende un alone caldo, il predellino ci casca dentro, e dalla
porta esce un rettangolo di luce che arriva sulla banchina, si allarga in
prospettiva e si specchia sulla linea gialla (`spillo()`, che respira piano). Il
resto del tempo il vagone è un blocco nero con due lumi rossi in coda, e il
faro: abbaglia quando arriva e quando parte — con la polvere che gli passa
dentro al cono — e si abbassa quando è fermo in banchina, perché lì nella
galleria non c'è niente da vedere. I fanali si vedono anche sui muri del buco,
bianco a sinistra dove il treno guarda, rosso a destra dove se ne andrà.

Con le porte aperte si preme **E** davanti al vagone, e si parte. Il viaggio non
è più un telo: sono **dieci secondi in prima persona** dentro al vagone, seduti
(`parti()`, in `museo/metro.js`). Il disegno è una prospettiva a un punto di
fuga, e il punto di fuga sta all'altezza degli occhi di chi è seduto: per questo
l'orizzonte resta alla stessa altezza in tutti i finestrini, e tutta la cassa
converge lì. Ci sono le panche verdi consumate, i pali, le maniglie che
oscillano insieme, i neon che sfarfallano (uno sì), e le **sagome nere sedute**:
quella accanto a te, di profilo, grande e controluce; le altre più avanti, una
per volta, sempre più piccole, e uno in piedi in fondo appeso a una maniglia. Il
vagone è **sporco e lurido**: macchie sulle pareti, graffi e ditate sul vetro,
gomme sul pavimento, e il buio che si mangia i bordi. Fuori, per i primi due
secondi, c'è ancora la galleria — pannelli e lampade che passano via di corsa —
poi si apre il paesaggio delle terre: cielo ocra e verde da tubo catodico, tre
righe di montagne che scorrono a velocità diverse, e **un occhio al posto del
sole**, basso sull'orizzonte, che ogni tanto si chiude. Sull'orizzonte del
finestrino più vicino la **lumaca** e il **carro armato** si inseguono, e non si
raggiungono mai. Nessuna scritta, per tutto il viaggio: solo quello che si vede
dal posto dove ci si è seduti. Poi il bianco, e si è in `terre/index.html`, la
spiaggia delle terre: cenere, mare nero che fa rumore statico, le stesse due
creature enormi viste da vicino — il carro davanti, la lumaca dietro — gli
omini con la valigia che camminano a 4-5 fotogrammi al secondo mentre il resto
va a sessanta, e nessun cartello: nessuna scritta, nemmeno qui.

Il viaggio si può provare senza browser: `cscript //nologo //E:jscript
museo\_viaggio-test.js 1280 720` carica `museo/metro.js` per davvero dentro a un
canvas finto che registra ogni chiamata, disegna la stazione per un ciclo intero
e poi tutti i seicento fotogrammi del viaggio, e si ferma al primo numero non
finito che arriva al disegno. Non guarda i colori — per quelli ci vuole un occhio
— ma che la scena esista, che le porte siano in asse col buco, che non ci sia
scrittura e che si arrivi alle terre.

Il treno delle terre si prova uguale, e più a fondo: `cscript //nologo
//E:jscript _prova-stazione.js` (l'esito finisce in `_prova-stazione.out`) carica
`terre/mondo.js` e `terre/stazione.js` in un canvas finto e gioca la stazione
intera — si arriva dalla buca, si aspetta il treno che entra dalla galleria, si
sale dalla porta, le porte si chiudono da sole, il treno riparte e si arriva al
museo. A ogni fotogramma controlla che niente sia `NaN`, che il treno non passi
il paraurti, che le porte siano in asse e che alla fine si arrivi al museo. In
fondo scrive `tutti i controlli passano`.

### Il foglio, e la luce che gli sta sopra

Le stanze del Foglio (`museo/foglio-stanze.js`) non sono la pianta di un
edificio: sono un edificio che si rimescola, e in cima — dove la pianta va sotto
zero — il soffitto sparisce e resta il cielo. Quelle stanze lì vedono il sole, e
il sole è **uno solo**: `sole()` lo calcola una volta per stanza (dove sta,
quanto è grande) e da lì lo prendono il cielo, il muro che gli sta davanti, il
pavimento e la luce. Se il sole fosse due volte, in due punti diversi, si
vedrebbe subito.

**ISOLE DEL FOGLIO SOSPESE** è la stanza che dice cosa è successo: la fantasia
oltre le stelle, prima della bonifica. Il cielo va dal blu al bianco, e in mezzo
galleggiano **cinque isole di carta** controluce — dorso quasi dritto, sotto
strappato, tre alberi che sono tre triangoli neri, i fili che pendono da sotto e
si perdono nell'aria. Si muovono piano, e le più lontane si muovono meno: la
parallasse la fa la camera (`cam.x`), non un timer. Attorno al sole ci sono
**sette raggi** che scendono fino al muro e **tre macchie di riverbero** sulla
diagonale, perché lì l'aria è polverosa e un obiettivo vero il sole se lo porta
dietro. Il muro, che è in controluce, ha una sola riga davvero chiara — il filo
di carta in cima — e una macchia di sole che passa fra due isole e cade storta;
il piede del muro resta l'unica ombra della stanza, e il pavimento ha la pozza di
luce dove sta il sole e tre ombre lunghe che ci fanno sopra le isole. Le stelle
restano, ma solo in alto e di meno — **46 invece di 90** — perché è il nome
della stanza a chiederle: *oltre* le stelle.

**LUCERNARIO DELLE ISOLE** è la stessa luce vista da dentro: il soffitto si è
aperto (`ceilingSun()`), e dentro al buco c'è il bianco, due isole appese ai
fili, i pannelli di fibra scollati che pendono, la polvere che cade controluce.
Da quel buco scende un **fascio** che si allarga fino al pavimento (`W.lights`),
e in fondo al fascio c'è la pozza: la luce non è un filtro messo sopra la stanza,
è una cosa che ci sta dentro. Nelle stanze col sole i neon restano accesi ma
valgono un quinto (`0,22`), perché lì la lampada non è più il neon. Le altre
stanze — quelle chiuse, il cortile, il piazzale, la scogliera del faro — non
hanno niente di tutto questo: nessuna isola, il filo del muro spento, le stelle
ancora novanta, e la luna al posto del sole.

Il controllo non è a occhio:

```
cscript //nologo //E:jscript _prova-foglio.js
```

carica `museo/foglio-stanze.js` dentro a un canvas finto e disegna **dodici
stanze per tre fotogrammi ciascuna**, poi guarda i conti: niente `NaN`, niente
numeri impazziti, ogni `save()` col suo `restore()` (195/195 nelle isole, 72/72
nel lucernario, 63/63 in una stanza chiusa), i gradienti con stop veri (alfa fra
0 e 1, niente `NaN` dentro le stringhe) e i raggi delle sorgenti mai negativi,
che un canvas vero li rifiuta. Poi guarda le cose: che le isole abbiano il sole
(un arco da 260), il cielo ritagliato prima dei raggi, quindici quadratici di
dorso e 46 stelle; che il soffitto del lucernario disegni 304 operazioni contro
le 79 di un soffitto chiuso; che la luce del lucernario faccia 73 operazioni
contro le 20 di una stanza al buio. La stanza intera viene **5.075 operazioni al
fotogramma** contro le 4.532 di un cortile di notte: un dodicesimo in più, per
l'unica stanza del Foglio che ha un cielo da disegnare. Il resoconto finisce in
`_prova-foglio.out`, e in fondo scrive `tutti i controlli passano`.

Sulle terre si cammina con lo **stesso coniglio del museo** (`museo/player.js` è
caricato anche lì, e `terre/mondo.js` gli passa posizione e stato), ma un filo più
piccolo — `T.SCALA_CONIGLIO = 0.82` — perché la strada è larga e lui deve starci
dentro. Il passo ha l'inerzia del corridoio ed è più svelto (390 piano, 720 di
corsa): si accelera, si scivola, si frena. Si guida **senza mouse**: **A / D** o
**← →** cammina, **SHIFT** corre, **SPAZIO** salta — e il salto si vede, perché la
quota del salto entra nella posizione dei piedi, non solo nei conti — **F**
colpisce con quello che si ha in mano, **E** entra e prende, **1 2 3** scelgono
l'arma (**C** le gira: gomma, forbici, acqua),
**R** accende la radio — la stazione di RadioKaoSs, la stessa del corridoio,
che qui suona in tutte le zone: spiaggia, bosco, fabbriche, Lucidus City.
**R** di nuovo è una pausa, non uno spegnimento: il pezzo resta fermo dov'è, e
riaccendendo riprende da quel secondo, non dall'inizio.
Il mouse però **si vede lo stesso**: la tela se lo disegna da sola (`mirino()`,
un cerchietto d'inchiostro col punto in mezzo) perché il cursore del sistema lì è
spento, e compare col primo movimento — chi gioca coi tasti non se lo trova in
mezzo agli occhi. Sopra i comandi veri si spegne, e il puntatore lo ridà il
browser.
Le case non hanno più una modalità loro: sono camere come le altre, si cammina di
lato, si salta sopra la testa di chi ti rincorre, e si colpisce.

**Non c'è più una riga di testo in fondo allo schermo.** Parlano solo i
personaggi, e quello che dicono resta appeso sopra la loro testa per un attimo:
un fumetto di carta con la coda verso chi l'ha detto (`T.parla(testo, secondi,
x)`). Il resto lo dice lo spazio. Dell'interfaccia restano due cose sole: in un
angolo quello che hai in mano, nell'altro il simbolo del suono.

Le zone si attraversano **nei due versi**: dalla spiaggia al bosco,
dal bosco alle rovine, dalle rovine alla città, e indietro per la stessa strada —
nessun vicolo cieco. La **spiaggia** è la prima: sabbia di cenere, i grattacieli
affondati in piedi nel mare, i lampioni che sono crocifissi appesi a un filo di
sangue, i tavoli apparecchiati, gli omini con la valigia che parlano; e
all'inizio della sabbia **i solchi della carrozza che ti ha portato** — se n'è
andata da sola, prima che ti svegliassi, e la sabbia se ne ricorda. Lì vicino la
sabbia si è aperta in una **buca con i gradini**, e sotto c'è **la stazione**:
piastrelle verdi, la galleria nera, un treno che aspetta in banchina con le porte
aperte — chi sale preme **E** e **guida**, e se non sale nessuno il vagone
riparte da solo all'indietro dopo sedici secondi, nel buio da dove è venuto. Più
avanti la
**lumaca inseguita da un carro armato**: immense tutte e due — il guscio sta
sopra i tetti, e il carro dietro è grande quanto lei — e passano per
l'orizzonte **oltre i palazzi**, che si disegnano dopo e gli tagliano le zampe:
si vede quello che esce sopra i tetti, e le due bestie non si raggiungono mai.
Poi il **bosco rosso**, dove al posto del sole c'è un **ragno
grande come il sole** che attraversa lo sfondo e non guarda nessuno, e fra i
tronchi ne passano altri che invece ti vedono: si fermano a due passi, si girano
e alzano le zampe davanti — le zampe contano i passi veri, e da fermo si fermano
anche loro — e ripartono solo quando te ne sei andato (gli alberi hanno la
corteccia come carne e i frutti come bulbi); le **rovine** (colonne
tagliate di netto, archi che non chiudono, statue con la testa per terra, e un
tempio greco intero con la porta accesa); la **città** (marmo, portici, facciate
greche, alberi che colano, ombre che parlano). In fondo alla città la strada non
finisce: si apre una **scalinata di marmo** che sale alla città di sopra, e da lì
si continua fino alle **fabbriche Latte Materno** (`terre/oltrecitta.js`). Sulla
scalinata le armi non si raccolgono più: restano i **segni di gesso** di quelle
che c'erano, e la voce manda all'armeria, che è l'unico posto dove si staccano
dal chiodo. La porta col ragno, in città, è l'unica che porta **fuori**.

### Sopra la stazione: il pianeta

La stazione è rimasta com'era. È cambiato quello che c'è in cima alle scale: non
più la spiaggia a stanze col salto attaccato, ma **il pianeta**
(`pianeta/index.html`), un mondo intero a blocchi che si scava, si costruisce e
si gira tutto a piedi, e che a forza di camminare verso destra torna da sinistra.
Le terre vecchie sono ancora lì, ma da questa porta non ci si arriva più.

```
../pianeta/index.html                 si riprende da dove si era
../pianeta/index.html?da=stazione     si esce dalle scale della metro
../pianeta/index.html?da=treno        si scende dal treno del museo, in banchina
../pianeta/index.html?nuovo=1         un pianeta nuovo (il vecchio si perde)
../pianeta/index.html?seme=1234       un pianeta preciso
../pianeta/index.html?vetro=0         senza il tubo catodico
```

Il giro, da sinistra a destra: **il mare nero** (coi grattacieli annegati),
**la spiaggia di cenere** (con la discesa della metro), **il bosco rosso** (alberi
con gli occhi, ragnatele, e il nido), **le rovine** (il tempio), **la città di
marmo** (palazzi con le scale a pioli e l'armeria), **le fabbriche Latte
Materno** (vasche di latte, ciminiere) e **la piana di cenere**, con la costola.
Sotto c'è tutto il resto: grotte, vene d'ossa, di ferro e d'occhi, cantine con le
casse, pozze di latte e di sangue che colano davvero, e più giù l'inchiostro, che
non si rompe.

- **Scavare e costruire.** Clic sinistro scava il blocco davanti, clic destro il
  muro di fondo; con un blocco in mano lo si posa. `Z` scambia i due strati.
  Le porte si aprono con `E`, le scale a pioli si salgono, il fungo fa rimbalzare.
- **Le armi.** Quindici forme (forbici, croce, mazza, falce, forchettone,
  ombrello, gomma, pistola, fionda, fucile, arco, cannone, lampadina, sputatela,
  accendino), ognuna comune, rara o **maledetta**: le maledette sono più forti ma
  piangono, bruciano, bevono la vita, tornano indietro o ridono. Si trovano nelle
  casse e si comprano all'armeria, che ne cambia quattro ogni giorno e si paga in
  ossa, ferro, occhi e seta.
- **Le bestie.** Cani, gabbiani, ragni, statue, teste, poliziotti, balie, vermi,
  falene, morti, sagome… dipendono dal posto, dalla profondità e dall'ora: di
  notte sono di più. Sull'altare del nido si sveglia **il ragno grande come il
  sole**, che ha tre fasi e spegne il ragno nel cielo del bosco quando muore.
- **Il giorno e la notte.** Un giorno dura dodici minuti; il sole è un occhio che
  sbatte le palpebre. Si salva da solo ogni trenta secondi, quando si chiude la
  pagina e quando si scende in metro (`localStorage`, chiave `pianeta:v1`: il seme
  più solo i blocchi cambiati, una ventina di kB). Da morti si perde un terzo
  delle ossa e ci si sveglia sulla spiaggia.

Il coniglio è lo stesso del museo (`museo/player.js`), il vetro è lo stesso delle
terre (`museo/gl.js` + `museo/fx.js`), il menu rosso e i comandi a dito sono quelli
di tutto il sito (`menu-rosso.js`, `comandi-touch.js`). Dal menu si può **scendere
alla metro**, e si riappare in stazione in fondo alle scale.

I file, in ordine di caricamento: `nucleo.js` (misure, rumore, tasti, suoni),
`blocchi.js` (i blocchi e il loro disegno a pezzi), `terra.js` (la generazione,
i liquidi, la luce, il salvataggio), `oggetti.js` (zaino, armi, armeria),
`corpo.js` (il coniglio che scava, salta, nuota e colpisce), `bestie.js` (le
bestie, il ragno, i proiettili), `cielo.js` (il giorno, il cielo e le sagome
dietro), `metro.js` (il treno, la fossa dei binari, le sagome sulle panche, gli
orologi) e `gioco.js` (il giro di ogni fotogramma, l'interfaccia, il menu).

#### Il pianeta rifatto: bordi, ombre, luce colorata, Lucidus City

Ispirato alle tecniche dei giochi a blocchi (nessun disegno preso da altri:
la grafica è quella del pianeta):

- **i bordi che si mangiano** (`blocchi.js`, `ORLO`): i materiali naturali non
  finiscono con una riga dritta. Verso l'aria l'orlo sporge frastagliato con
  l'inchiostro sul profilo; dove due materiali si toccano, quello «sopra»
  (cenere > terra > pietra...) sbava nell'altro. Le cose costruite restano dritte.
- **ombre morbide**: i blocchi davanti fanno ombra sfumata sui muri di fondo, da
  tutti e quattro i lati.
- **luce colorata** (`terra.js`, `LUCE.r/g/b`): lampade calde, neon freddi,
  insegne rosa e gialle, il sangue che arrossa; il treno della metro fa luce calda.
- **Lucidus City**: la città del pianeta è diventata una gola di torri strette,
  passerelle di grata con le porte e i cavi, e le insegne che sono figure al
  neon (un dente, un bulbo, un occhio: blocchi 53–55). Nel cielo, torri con le
  finestre accese, cartelloni al neon e il megapalazzo col lume in cima.
- **sotto terra** il fondo lontano ha gli strati della roccia e i tubi vecchi.

#### La metro del pianeta

La stazione non è più una pagina a parte: è **dentro il pianeta**, sotto la
spiaggia, fatta dei suoi blocchi (`stazione()` in `terra.js`). Una tettoia di
lamiera col cartello M e un lampione a croce segnano la discesa; **quindici
gradini** scendono dalla cenere in una sala lunga **ottantaquattro blocchi**:
neon sotto il soffitto (uno ogni sei blocchi, e qualcuno sfarfalla), maioliche
bianche sporche con la fascia verde, **colonne fatte di tre pezzi che si
incastrano** (capitello, fusto, base), panche verdi, la biglietteria in fondo
alle scale e gli orologi rossi a segmenti, ognuno su un'ora diversa, che ogni
tanto impazziscono. Sulle panche siedono **le sagome nere**, che respirano e non
salgono mai.

Dietro la banchina c'è **la fossa dei binari**, che continua nella roccia per
cinquanta blocchi da ogni lato: chi scava la ritrova. È un muro di fondo nuovo,
`galleria`, che il disegno dei blocchi salta (lo dipinge `metro.js`, coi pannelli
arrugginiti e i cavi che pendono da una staffa all'altra) ma che ferma il sole
come un muro vero. Così il treno sta **in un piano suo**: si disegna dopo il
cielo e prima dei blocchi, e la banchina, i gradini sospesi e le colonne gli
passano davanti, mentre il coniglio passa davanti a tutto.

Il treno ha tre vagoni neri con la cintura color osso e la riga rossa, il muso a
destra col faro e due lumi rossi in coda, i finestrini accesi con gli schienali
verdi e le teste che non si voltano. Le sue luci **illuminano davvero** la sala
(`W.LUCE.dinamiche`): i finestrini, il faro davanti al muso, e la luce calda che
esce dalle porte aperte e casca sulla banchina. È una macchina a stati:

| stato | cosa succede |
| --- | --- |
| `vuoto` | la galleria è buia, il semaforo sopra la bocca di sinistra è rosso |
| `arriva` | esce dalla galleria di sinistra col faro, frena (e stride), si ferma con la porta buona a metà sala |
| `fermo` | le porte si aprono, venti secondi in banchina (tre, per chi è appena sceso) |
| `chiude` | le porte si richiudono |
| `parte` | se ne va dalla galleria di destra, e dopo un po' ne arriva un altro |

Alla porta aperta compare **E · sali**: si sale, le porte si chiudono, il treno
parte, e di là c'è il museo (`museo.html?stanza=hub&x=11240&da=treno`), col
viaggio che si riavvolge. Il treno del museo adesso arriva qui
(`pianeta/index.html?da=treno`): si scende dalla porta buona e il vagone riparte
subito. In stazione non nasce nessuna bestia (`inStazione()` in `bestie.js`),
nemmeno di notte, anche se la fossa è buia. Dal menu, **scendi alla metro**
porta in banchina con un sipario d'inchiostro. La stazione vecchia delle terre
(`terre/index.html?zona=stazione`) c'è ancora, ma il treno non ci passa più.

I suoni sono del sintetizzatore del pianeta, come tutti gli altri: `treno` (il
rombo), `freno`, `porte` (lo sbuffo e i due rintocchi) e `rotaia` (i giunti, più
fitti quanto più va forte). Dei giochi a blocchi si sono prese solo le tecniche
per far sentire la profondità (i piani uno dietro l'altro, le luci che vengono
dalle cose, i pezzi che si incastrano); il disegno è quello delle terre.

### I monitor di Charles e dei disegni, e le stanze più belle
In «Chi sono», nel Codice e nel corridoio ci sono dei tubi catodici, scritti in caratteri. Un po' c'è la faccia di Charles, la stessa testa 3D di *montatore.exe*: gli occhi seguono il coniglio e ogni tanto si chiudono. Un po' ci sono i disegni animati: chi corre, la lumaca che striscia, il ragno e il carro armato che avanzano, la fuga dal ragno. Ogni monitor cambia canale per conto suo, ogni 9-18 secondi.

- `museo/monitor.js`: dove stanno i monitor (`metti`), la cassa dipinta, lo sguardo e le palpebre. Per aggiungerne uno basta una riga in `metti`.
- `museo/volti-charles.webp`: la testa 3D non si carica nel museo. È fotografata una volta (9 sguardi × 3 altezze × 3 palpebre, 200 KB) da `audio/prova-faccia.html`.
- `museo/disegni.webp`: i disegni animati, 5 cicli da 16 fotogrammi (160 × 120) in un'immagine sola. Li disegna `python tools/disegni-animati.py` (serve Pillow); per aggiungere un ciclo si aggiunge una riga, e si aggiorna `CICLI` in `monitor.js` e in `inferno.js` e il 5 di `disegno()` in `fx.js`.
- `FX.codice` in `museo/fx.js`: riscrive il fotogramma in lettere sulla scheda video. Senza WebGL lo fa `vetri2D`, a mano.
- `museo/belle.js`: i fondali di «Chi sono», Codice, Archivio, Visual, Illustrazioni e Zona larga. Si dipingono a pezzi una volta sola e poi si incollano. `PASTA` dice, stanza per stanza, quanto è bagnato il pavimento, quanto sbordano le luci e il colore di ombre e luci.
- `museo/pozzo.js`: Radio KaOsS (stanza III), lo studio in fondo al Pozzo. Insegna, il vetro «IN ONDA» con la faccia di Charles in codice che segue il cursore (`monitor.js`, tipo `vetro`), cinque nicchie (una per episodio), jukebox, trasmettitore, bocca del pozzo.
- `museo/cieli.js`: lo sfondo di Memorie del Cosmo (stanza IV): cielo con l'Occhio, città, B-E-P-E, scafo e vetrate sullo spazio, un colore e un segno per ogni memoria (`TEMI`). Le cose che si toccano restano in `museo/cosmo.js`.
- L'alone, il rilievo e il pavimento bagnato valgono solo per il museo: il pianeta usa lo stesso `fx.js` ma resta com'era. La spiaggia ha il suo shader (`spiaggia/fondale.js`).

### Punkman, la discesa, il corridoio che non va bene, i passaggi

**Punkman 3D** (`kaoss3d/gioco3.js`, `kaoss3d/punkman/`): Pac-Man in prima
persona. Si mangiano tutti i denti da latte, gli occhi grandi fanno venire fame
(e allora i mostri si mordono; il boccone si può sputare addosso agli altri).
Ogni livello finito ne costruisce un altro: labirinto, muri, colori, pavimento,
luci, manifesti, mostri e nome escono da un seme (`labirinto.js`, `mondo.js`,
`nemici.js`). `node tools/prova-punkman.mjs` controlla 720 livelli.

- **Da dove si entra, lì si torna.** Tre porte, un gioco solo: il bottone 3
  dell'ascensore, il manifesto «Punkman» della piazza 3D, e la **terza porta della
  soffitta** nel museo 2D. Quella apre `radio-kaoss.html?stanza=gioco3&da=2d`:
  `da=2d` fa scrivere «torna al museo» sul tasto e riporta in soffitta davanti
  alla porta (`ctx.da2d`, `ctx.tornaAl2d` in `main.js`). Se dal menu si va in
  un'altra stanza del 3D, da lì in poi si è nel 3D. Aperto così non costruisce la
  piazza, e parte prima.
- **I mostri** (`nemici.js`): sagome nere, cappotto strappato, un occhio per testa,
  la cresta accesa. Il filo di luce sul bordo è del loro colore. Chi ti prende ti
  viene davanti e si piega su di te (`prendi()`).
- **I vicoli** (`mondo.js`): i manifesti strappati sono i disegni di
  `opere/telefono`; le pozzanghere specchiano davvero (il mondo è disegnato una
  seconda volta a testa in giù sotto il pavimento, non è un effetto); i neon ogni
  tanto sono rotti; dai cavi pendono scarpe e lampadine. I colori vanno a coppie
  scelte a mano (`COLORI` in `labirinto.js`).
- La terza porta di prima, un labirinto di carne disegnato a raggi, è in
  `cestino/terza-porta-vecchia/`; `terza-porta/index.html` rimanda qui.

**La discesa** (`museo/botola.js`): quello che c'è sotto la botola del
corridoio 2D. Appesi a un filo si scende cinque piani (mattoni, bocche, mani,
occhi, tela) col ragno alle spalle, poi i ruoli si rovesciano: il ragno sei tu,
e il coniglio si acchiappa in pochi secondi (`LONTANO`, `PRESO`,
`SULFILO`; con S si va più svelti). Stare fermi non basta: bisogna muoversi. A D dondola,
W frena, S giù, Esc torna su; sul telefono la levetta. Alla fine si torna al
banco del pinguino, come prima. `node tools/prova-botola.mjs` la gioca da sola
e dice se ogni piano si può finire, anche con un giocatore scarso. `museo/sotterraneo.js` è rimasto solo per
la botola disegnata; i due piani di prima sono in `cestino/botola-due-piani`.

**Il corridoio** (`museo/perturba.js`): il vestito della stanza `hub`. Damasco
di occhi chiusi che si aprono quando ti fermi, denti nella cornice, facce nel
legno, gente che si vede solo riflessa, porte socchiuse
e il buio che passa. Le altre sale tengono i pittori di sempre.

**La stanza del diavolo** (`museo/diavolo.js`, stanza `lucidus`, quella con
l'EXIT): la stanza è una bocca e tu ci sei dentro. Denti sopra e sotto, il
palato che respira, i pazienti appesi per i piedi, e lui nella gola. Ogni pochi
secondi la luce salta: quando torna, lui ha cambiato posa, o non c'è. Le pose
e quanto durano sono in `DUR`; per guardarne una ferma: `MUSEO.DIAVOLO.posa("via")` dalla
console. Quello che sta fermo si dipinge una volta sola.

**Charles negli schermi**: bianco, nero e rosso, sempre fatto di lettere. Ogni
lettera prende luce dal pezzo di foto che ha sotto (`CODICE` in `museo/fx.js`).
Le 81 pose (`museo/volti-charles.webp`) si rifanno con `tools/volti-charles.py`.

**I passaggi** (`passaggio.js`): da una pagina all'altra la musica sfuma e
l'occhio si chiude; di là si riapre. Va nel `<head>` dopo `audio-spento.js`.

### Dicembre 2026: più leggero sul computer, e le cose nuove
- **L'accesso** (`liminal/bocca.js`): si apre subito sul login, impaginato come quello di Windows (foto, EB, «Accedi», ora, suono e riavvio).
  L'accensione con le scritte resta su `?riavvio`. La bocca la dipinge il processore, tutto il resto lo stampa la scheda video (`pennello()`).
- **Il corridoio** (`liminal/corridoio.js`): finché non è pronto si vede la foto ferma (`corridoio-largo/alto.webp`), poi la tela ci sfuma sopra.
  Carta da parati di occhi (`tools/liminal-forgia/trama.py`), i neon che accendono l'aria (`FASCI`), un'ombra in fondo (`S.chi`).
- **Dal corridoio ai disegni non si passa dal nero**: `morfosi()` in `liminal/storia.js`; quando comincia lo dice `uscita()` in `viaggio.js`.
- **La corda** (`liminal/carrucola.js`): solo col mouse, a destra. Si tira per scendere o salire; un clic porta alla fermata dopo.
- **Il peso** (`peso.js`, primo script di ogni pagina): guarda la scheda video e sceglie `forte`, `debole` (grafica integrata) o `senza` (accelerazione spenta). Da lì dipendono i pixel disegnati in Liminal, museo e 3D, e sugli schermi a 120–240 Hz le animazioni girano a circa 60. Per provare: `?peso=forte|debole|senza` (resta finché chiudi la scheda).
- **I pacchi** (`kaoss3d/impacchetta.js`): nelle stanze 3D i pezzi fermi con la stessa materia si disegnano in un colpo solo; se uno si muove, esce dal pacco. `?sfusi` li spegne, per confrontare.
- **La memoria** (`memoria.js`, service worker) tiene sul computer SOLO i file con `?v=` e `vendor/` (e il pacchetto del 3D, per chi l'ha scaricato): per questo il numero va alzato ogni volta che un file cambia. E mentre guardi il quadro di un sito, `anticipa()` in `avvio.js` comincia a scaricarlo.
- **La scomposizione** (`liminal/scomponi.js`): dall'occhio al video, dal video al corridoio, e all'apertura dei quattro siti, quello che hai davanti si stacca a caratteri, i caratteri fanno un'iride e si rimettono insieme in quello che si apre. Per museo e 3D (che sono altre pagine) l'iride continua di là: lo stesso file sta in cima a `museo.html` e `radio-kaoss.html` con `data-arrivo`. Durate in cima al file (`VIA`, `GIRO`, `TORNA`). Con «meno movimento» o senza WebGL2 si torna alle sfumature di prima.
- **I video in 3D** (`kaoss3d/schermi.js`): sul computer se ne accendono tre insieme, non più dodici. In cielo il video è una proiezione, senza lettere.
- **I gradini della qualità** (`LIVELLI` in `kaoss3d/main.js`): sul computer `k` è una frazione dei pixel veri, e l'ultimo si ricorda.
- **Un seme di casa nei shader va passato `flat`**: sfumato fra i vertici faceva frizzare legno e mattoni (`facciata` in `notte04/luce.js`).
- **Radio KaOsS nel museo** (`museo/pozzo.js`): la stessa stanza, marcia (`marcio`, `guasto`, `guastoVivo`, `occhioCassa`).

### L'inferno di liminal.exe: la pagina è lo schermo di un computer su una scrivania
`liminal/inferno.js`. Se nessuno tocca niente per 10 secondi (`FERMO`), ovunque nella pagina, la camera si allontana, e si scopre che la
pagina era un monitor acceso su una scrivania; dietro, al posto del muro, c'è l'inferno: un lago di lava in una città
bruciata. Con Ctrl e -, o stringendo due dita, subito. Parte dall'occhio o davanti a un sito del corridoio.

- **Come sta in piedi**: il canvas (WebGL2 nudo) copre tutto e ha un buco dove c'è lo schermo del monitor; da lì si vede la
  pagina vera, rimpicciolita, che continua a muoversi.
- **Nessuna scritta e nessun bottone**: testata, sfera del menu, tasto del suono e testi dei siti spariscono. Sopra c'è solo
  `.inf-vetro`, un tasto invisibile grande quanto lo schermo.
- **Le immagini** (`liminal/scrivania/`, formato largo e alto) sono fatte in Blender. `vista` è il panorama, `maschera` dice
  dove scorre la lava e dove passano le nuvole, `luce` la scrivania illuminata dal fuoco, `monitor` la luce dello schermo.
  Sopra, lo shader fa scorrere la lava e le nuvole, accende i lampi, le braci, il fumo della sigaretta.
- **Per rifarle** (`pip install bpy pillow numpy`): `tools/liminal-forgia/vista.py largo 2200 36`, `scrivania.py largo luce
  2200 56`, `scrivania.py largo monitor 2200 36`, lo stesso con `alto` e 1400, poi `monta.py largo` e `monta.py alto`. Se cambi
  un'immagine alza `V` in cima a `inferno.js`.
- **Si torna** con un clic o un tocco in qualsiasi punto, con qualsiasi tasto, con la rotella o scorrendo col dito.
- **`geometria()`** mette tutto al suo posto a ogni misura: parte da dove sta lo schermo nella foto e da quanto tavolo
  si vede sotto. Colori: nero, rosso, osso. Niente rosa.
- La cattedrale di server di prima sta in `cestino/liminal-cattedrale/`.

### Il pianeta sul telefono, e Gabriele
- `pianeta/tocco.js`: levetta, disco con l'oggetto in mano, salto, zaino, mappa; si scava e si costruisce toccando il mondo.
- `pianeta/primogenito.js`: il bambino ombra. Si incontra dal secondo giorno, solo nelle terre dell'orrore mai viste, che piange. Muta col passare del gioco; non ha bocca e non ci sono scritte: il nome compare solo quando è completo.

### Il vetro: un solo tubo per tutto il sito

Le sezioni giocabili — le terre, la spiaggia onirica e il cosmo —
non hanno un filtro loro: caricano il **vetro del museo** (`museo/gl.js` e
`museo/fx.js`, gli stessi file del corridoio) e alla fine di ogni fotogramma
passano il disegno in `FX.composite` con i **numeri del museo**, non con numeri
tarati per sezione: curvatura, fosfori, aberrazione, scanline, grana, polvere,
vignetta. Ci passa dentro tutto quello che è già disegnato — la zona, le bestie,
il coniglio, i fumetti — senza che nessuna zona lo sappia.

Ogni pagina ha un canvas `#vetro` sopra la tela. Quando lo shader parte il body
prende `.vetro`, e il velo CSS che c'era prima (`#vhs` nelle terre, `#crt` nella
spiaggia e nel cosmo) si spegne: due veli insieme
sarebbero due arie diverse. Se WebGL non c'è — o se si chiede `?vetro=0` — il
canvas resta spento e vale il velo CSS, cioè esattamente quello di prima.

Charles e la radio non hanno un vestito loro: sono i fogli del museo
(`museo/charles.css`, `museo/radio-schermo.css`), e stanno **sopra** il vetro,
come nel corridoio — la scocca del tubo è quella, ma il testo si legge.

Dentro le case non c'è niente in tre dimensioni: sono **cinque stanze in due
dimensioni**, viste di profilo — la parete con la sua carta, il pavimento di assi,
i mobili appoggiati al muro (armadio, credenza, divano, vasca, altare,
rastrelliera, incudine) e una lampada che pende e fa un cono di luce. Si entra
**dalla porta** e si esce dalla stessa. **Non ci sono più armi in giro per le
case**: l'unica cosa appesa è nell'**armeria abbandonata**, che è anche l'unica
casa vuota, e sono le due che contano — la **gomma da cancellare**, che non fa
male ma fa sparire, e le **forbici**, che tagliano in due. Si staccano dal chiodo
con **E**: non si comprano, non c'è nessun banco e nessun prezzo. Prima di
arrivarci, in mano c'è scritto «niente», **C** non cambia niente e **F** non fa
niente.

**Chi abita le altre case non vuole ospiti.** Appena entri ti dice di uscire, e
dopo un istante ti viene addosso: cammina piano (250 contro i tuoi 390), quindi
si può scappare — o saltargli sopra la testa — ma se ti prende sei morto, e
finisci al tempio. Difendersi si può **solo con quello che hai preso in
armeria**, e si vede: la **gomma** strofina il nemico via dal muro (strisce
chiare che salgono, briciole che cadono, e al posto suo resta il rettangolo
strofinato), le **forbici** si aprono e si chiudono e lo tagliano in due metà che
si separano e cadono. Chi è stato cancellato o tagliato **dentro una casa** resta
fuori per sempre (`MUSEO.STATO.uccidi("casa:lampada")`), e al suo posto resta il
segno. **La gente per strada no**: gli omini con la valigia e le ombre con la
lampadina non hanno una chiave nel quaderno, e tornano al loro posto ogni volta
che si rientra in zona — la fila si rifà intera, come la prima volta. Sono gente,
non mostri: chi ne cancella uno non deve trovare la strada bucata per sempre. Gli
agenti del preingresso fanno anche di più: chi cade viene sostituito dopo una
ventina di secondi — il **cambio turno** — e il posto di blocco non resta mai
vuoto; ad avvertire è sempre chi ha la faccia, mai il cartello «ALT», che non ha
mai detto una parola.

La porta col ragno è **una sola, in due posti**: quella in fondo alla città e
quella a metà del bosco si aprono allo stesso modo
(`MUSEO.STATO.sblocca("ragno")`). Quella in città porta in soffitta, davanti alla
grata n.2; quella del bosco è il checkpoint del ramo, e di là il bosco continua
(vedi «La porta a metà bosco»).

Il **tempio** non è più un tempio, ed è il posto dove si finisce quando si muore:
è un **bosco rosso** — non per le foglie, per la luce, che non ha una sorgente e
sta fra i tronchi come se qualcuno avesse lasciato acceso qualcosa di grosso
molto lontano (`terre/tempio.js`). In mezzo al bosco, ferma, c'è **la donna**: non
ha il vestito nero, è nera lei — una sagoma ritagliata nella luce, senza faccia,
con due occhi rossi che sono l'unica cosa che si accende. Non insegue e non parla
per prima. Le si cammina davanti e si preme **E**: chiede una cosa sola, «vuoi
rincarnarti?», e si risponde **sì o no con le frecce** — mentre si risponde il
coniglio non cammina. Se si dice no la donna non insiste («allora resta»), e il
rosso non smette; se si dice sì il bosco si chiude, il rosso sale dal basso, e
dall'altra parte del buio c'è il pinguino con la sua unica battuta — «non sono
affari miei» — che è **lo stesso pinguino del banco della hub**. Poi si rinasce
lì: `../museo.html?stanza=hub&da=morte` riporta al corridoio, davanti al bancone,
e lui ha la battuta del ritorno già pronta (`peng.terre`). Non si torna dove si è
morti — chi ti ha ucciso è ancora là. Il coniglio dice una riga sola — «te la sei
cercata» — e **non c'è nessun pannello e nessuna scritta da leggere**: la strada
per il museo passa dal pinguino, non dal punto in cui sei caduto. L'unica riga che
si legge è quella che passa **sul sipario**, mentre il nero sale: chi ti ha preso
lo dice con le sue parole (`T.muori("il ragno nero")` → la frase resta sul buio
per un secondo e mezzo, `terre/mondo.js`), così si sa perché si è finiti nel rosso
invece di pensare a un errore del gioco. Prima il sipario scendeva muto, e non lo
diceva nessuno.

**Il suono delle terre è un sintetizzatore, non una traccia.** In `terre/suono.js`
non c'è un solo file audio: ci sono rumore rosa, filtri e onde, e un riverbero
fatto in casa — un impulso di rumore che decade in 2,8 secondi — perché uno
spazio senza coda si sente subito che è finto. Ogni zona ha il suo tappeto, che
non finisce mai e che si sposta in un secondo e mezzo quando si cambia posto: il
**mare di cenere** della spiaggia (un filtro che si apre e si chiude come
un'onda, un sub a 43 Hz sotto tutto, e ogni tanto il segnale di una boa che non
c'è più), il **vento del bosco** dentro una risonanza stretta, con i legni che si
muovono e un uccello che non si vede, l'**eco delle rovine** (gocce, e una coda
lunghissima), il **marmo** della città con una campana lontana ogni tanto, l'aria
chiusa delle **case** (il pavimento che si lamenta, riverbero corto) e il **coro
fermo** del tempio. Sopra l'ambiente, poche note rade — campane, legni, cori —
prese da una scala diversa per zona: non c'è mai una melodia, e fra una nota e
l'altra c'è sempre posto per sentire dove sei finito.

Quello che succede si sente per nome: `T.suono("porta")`, `T.suono("carrozza")`,
`T.suono("grido")`. I **passi cambiano con la superficie** (sabbia, terra,
pietra, marmo, legno), il **salto** è un soffio che sale e l'atterraggio è forte
quanto è stato alto il salto, il **fumetto** fa tre bollicine quando appare, la
**gomma** strofina (cinque colpi di rumore filtrato) e le **forbici** fanno due
scatti metallici; chi viene cancellato o tagliato ha il suo suono — la gomma che
porta via tutto, le due metà che cadono. Quando un inquilino ti è addosso **il
cuore batte** (`T.tensione(0.9)`), e il grido che fa appena entri non è una voce
registrata: è un dente di sega con due formanti che si spostano.

Il primo tasto accende il mondo sonoro (il browser non lascia partire niente
prima di un gesto) e il **♪** in alto a sinistra lo spegne: la scelta resta
ricordata (`localStorage: terre:suono`), e senza `AudioContext` — o con il suono
spento — tutto tace e il gioco va avanti lo stesso.

Il giro intero si prova senza browser: `cscript //nologo //E:jscript
_prova-spiaggia.js`, che carica `terre/*.js` per davvero dentro a un canvas finto
e cammina dalla spiaggia alla città e **ritorno**, prova il salto (e che il
coniglio disegnato stia per aria), prende la carrozza, apre tutte e cinque le
case, stacca gomma e forbici dai chiodi, si fa inseguire dall'inquilina, la
cancella, taglia il prete, si fa prendere e finisce al tempio. In fondo monta un
**AudioContext finto** e controlla che il sintetizzatore si costruisca, che tutti
i diciannove suoni partano e che i passi non suonino più di uno ogni mezzo passo.
Il resoconto finisce in `_prova-spiaggia.out`.

Il bosco e la città oltre hanno il loro banco, più corto e più cattivo:
`cscript //nologo //E:jscript _prova-terre.js` attraversa il bosco da un capo
all'altro guardando ogni fotogramma (coordinate NaN, `save()` senza `restore()`),
poi si mette davanti a un ragno e controlla che si fermi, si giri e alzi le zampe
invece di passargli attraverso — e che riparta quando resta solo; sulla scalinata
controlla che le armi non si raccolgano più (restano i segni di gesso, e la voce
manda all'armeria). Il resoconto finisce in `_prova-terre.out`, e il quaderno del
viaggio — dove si è fermato, se si ferma — in `_prova-terre.log`.

Il tasto R ha il suo banco: `cscript //nologo //E:jscript _prova-radio.js`
carica `museo/data.js`, `museo/radio.js` e `terre/mondo.js` come li carica la
pagina, preme R e guarda che la stazione parta davvero (che i pezzi puntino a
`../RadioKaoSs/…`, perché le terre stanno un gradino più giù), che il fumetto
dica cosa è successo, che R **non** cambi più l'arma e che a cambiarla sia C.
Poi controlla che R sia **play e pausa** e non un interruttore: il pezzo non si
ricarica, il punto resta dov'era, e riaccendendo si riprende da lì. E che il
mazzo non si fermi: finita una canzone parte la successiva, e per due giri di
scaletta interi la radio non resta mai muta — quando le carte finiscono si
rimescola e si continua.




### liminal.exe: l'occhio, la descrizione, il corridoio

Dopo l'accesso c'è **la pagina delle scelte** (`liminal/viaggio.js`): si scorre, e si va avanti in un posto solo.

1. **L'occhio**, da solo, con lo spazio intorno. Cliccandolo parte lo spot. Sotto cadono poche gocce di codice: toccandole
   si scende da soli.
2. **La pupilla**: l'occhio è un pozzo di codice, e scorrendo ci si cade dentro. Ogni segno dell'occhio disegnato da
   `bocca.js` ha il suo gemello nello spazio, sullo stesso raggio (`pozzo()` in `corridoio.js`): il passaggio non si vede.
3. **La descrizione**: nel nero, in fondo; ogni parola arriva in codice e poi si legge.
4. **Il corridoio**: si accende la luce e si cammina. Un sito alla volta: l'immagine appesa davanti (`liminal/siti/*.webp`,
   640×800), il nome, che cos'è, «Entra». Ci portano anche `#porte`, la fine dello spot e il tasto che risale.

Poi si spegne tutto e comincia la storia (`liminal/storia.js`). I siti, con le loro descrizioni, sono nella lista `PORTE` di
`avvio.js`: togliendone uno il corridoio si accorcia da solo.

Il mondo lo disegna `liminal/corridoio.js` (WebGL2 nudo, un canvas solo). Il corridoio è un modello fatto in Blender con la
luce già cotta (`corridoio.bin`, `corridoio-luce.webp`, `corridoio-trama.webp`); gli script stanno in `tools/liminal-forgia/`
(`corridoio.py forma`, poi `luce 0`, `luce 1`, `luce 2`, poi `unisci`; `trama.py` per i muri). Se rifai i file alza `V` in
cima a `corridoio.js`. Quanto dura ogni pezzo è scritto in cima a `viaggio.js` (`PAROLE`, `LETTE`, `BUIO`, `VIA`, `PRIMO`,
`PASSO`, `USCITA`, in schermate). Senza WebGL2 le stesse cose stanno una sotto l'altra, e dietro c'è una foto ferma
(`corridoio-largo.webp`, `corridoio-alto.webp`). I neuroni e i nervi di prima stanno in `cestino/liminal-neuroni/`, il
corridoio filmato in `cestino/liminal-corridoio-filmato/`.

### Lucidus: la luce

`kaoss3d/lucidus-luce.js` è tutto quello che rende bello il labirinto senza aggiungere luci vere (stessa velocità di prima):
i pavimenti bagnati in cui si specchiano neon, insegne, frigoriferi e teste accese dei nemici (`bagna`, la quantità d'acqua
si decide in `gioco2.js`); i muri con lo zoccolo del colore del reparto (`vernicia`, colori in `REPARTI`); i fasci sotto i
neon; la stoffa delle tute (`orlo`). Ogni reparto ha la sua luce e la sua insegna appesa (`INSEGNE` in `gioco2.js`). Il
filtro del nastro qui è spento: l'immagine passa dallo stesso obiettivo del mondo fuori (`ottica` in `main.js`).

### Lucidus: alla lunga, i robot, i nemici, il pavimento

- **Quanto diventa difficile** sta tutto in `kaoss3d/lucidus-ondate.js` (solo numeri). Le prime cinque ondate sono quelle di
  sempre. Poi `curva(n)`: vita ×2,1 alla decima, ×3,6 alla quindicesima; danno, passo, quanti insieme; la pausa scende da 120
  a 64 secondi; dalla quindicesima due direttori, dalla ventesima tre. Un colpo solo non toglie mai più di 62 di vita. Dalla sesta
  la ditta dà **ordini** (`ORDINI`: senza corrente, sciame, tute corazzate, interferenza, straordinario, ritiro merce,
  demolizione, doppio turno): uno per ondata, due dalla dodicesima, tre dalla diciottesima. `studia()` guarda come giochi e
  manda chi ti dà fastidio. Ricomprando la stessa cosa il prezzo sale (`carezza`).
- **Il sabotatore** (dall'ottava): non cerca te, cerca torrette e robot, e li spegne per sette secondi.
- **I robot** prendono ordini (**H**, o ORDINE sul telefono: seguimi / resta qui), salgono di grado (`GRADI`: quindici e
  quarantacinque nemici spenti; il cerchio sulle braccia) e quando cadono restano a terra 45 secondi: guardandoli e tenendo
  premuto V si rialzano. Le frasi importanti passano da `nota()` in `gioco2.js` (`say` nel sito 3D tace).
- **Due versioni dei modelli.** Quelli base stanno in `gioco2.js`. Chi ha scaricato il pacchetto (sotto) vede quelli belli:
  `kaoss3d/automi.js` (i robot: elettrodomestici del 1963, la faccia è uno shader) e `kaoss3d/lucidus-nemici.js` (gli uomini
  lampadina: abiti in `ABITI`, la faccia piegata nel filamento in `FACCE`). Stessi snodi, quindi si muovono, si smembrano e
  si spengono con lo stesso codice (`corpoBase` / `NE.corpo`, `autoBase` / `AU.crea…`).
- **Il pavimento si rompe dappertutto** (`kaoss3d/lucidus-suolo.js`), con ogni arma: prima le crepe, poi una voragine vera (lo
  shader non disegna quello che sta dentro il bordo, sotto c'è la fossa). Sul bordo si allarga fino a `RMAX`; quello che ci sta
  sopra va giù; i nemici ci cadono finché non è piena, e dalle ondate alte imparano a saltarla. Resta intero solo il passo
  davanti all'ascensore (`nelSicuro`), dove si nasce.

### Il fattorino, il pacchetto, la grafica migliore

- **Il fattorino** (`kaoss3d/fattorino.js`): la prima volta in piazza un robot ti viene incontro e chiede due cose: vuoi scaricare
  tutto il sito 3D? vuoi gli shader? Le frasi sono in `DICE`. Chi ha detto di no non se lo ritrova davanti: sta accanto al
  manifesto, e toccandolo si cambia idea. Dicendo di no il sito resta com'era, e Lucidus ha i modelli base a tinta unita. Le stesse scelte sono in Esc → opzioni → grafica.
- **Monta lui tutte le stanze** (`ctx.montaTutto()` in `main.js`, `montale()` in `fattorino.js`): finito di scaricare, e poi
  all'inizio di ogni visita di chi ha il pacchetto, ti tiene lì davanti e una alla volta costruisce le tredici stanze, ci entra di
  nascosto (l'immagine resta sulla piazza), le fa vivere un momento, prepara shader, immagini e forme, e torna. Dopo **nessuna porta
  ha più la schermata del caricamento**. Le stanze vivono finché la pagina è aperta: per questo lo rifà a ogni visita. «Salta»: si
  entra subito, e le stanze che mancano caricano alla porta come una volta. Una stanza nuova: metterla in `GIRO`. Sul telefono, e
  coi computer fino a 4 GB, le immagini di ogni stanza montata si tolgono dalla scheda video e tornano entrando (tutte insieme
  sarebbero 640 MB, sul computer 1,2 GB). Con 2 GB o senza scheda video non monta niente. Mentre monta, `montando` è vero e
  `body.monta` nasconde le scritte dei giochi. Una stanza può spostare la telecamera mentre nasce: si rimette a posto da sola.
- **Monta in due giri.** Nel primo costruisce tutte le stanze e fa partire i loro shader senza aspettarli: la scheda video li prepara
  tutti insieme mentre lui costruisce la stanza dopo. Nel secondo ripassa e disegna ogni stanza una volta. Prima aspettava la fine di
  una per cominciare l'altra.
- **Meno shader.** Erano 641 per tutto il sito, adesso sono circa 430. Due cose: (1) in `vendor/three/build/three.module.min.js` c'è
  una riga nostra (cerca «EB:») — chi non riceve luce non dipende da quante luci ci sono nella stanza, quindi uno shader solo va bene
  dappertutto; se si aggiorna three va rimessa, e si alza `?v=` in `radio-kaoss.html`; (2) nelle stanze del museo si preparano solo
  le armi che lì si possono avere (`altrui()` in `ovunque.js`).
- **Chi si disegna da solo** (Punkman) ha `scalda(renderer, camera)`: è la sua prova generale, la chiama `riscalda()` in `main.js`.
- **Il pacchetto** (`kaoss3d/pacco.js`, elenco in `pacco.json`): tutto il sito 3D — codice, immagini, modelli, le cinque canzoni dei
  ripetitori, lo spot — 32 MB sul computer, 20 sul telefono, più 15 di canzoni e video che arrivano dopo, in silenzio, mentre giri (`dopo` in `pacco.json`) — nella scatola `eb-pacco` del browser; poi li dà `memoria.js`, anche a
  pezzi (i suoni si chiedono così). Fuori restano solo i video di YouTube e le canzoni della radio (182 MB). A ogni visita una richiesta di pochi byte (`pacco-v.txt`) dice se il sito è cambiato: i file
  vecchi si buttano prima di usarli e i nuovi arrivano da soli.
  **Prima di pubblicare qualcosa del 3D: `node tools/pacco.mjs`** (con `--controlla` dice solo se l'elenco è vecchio). Una stanza
  nuova che carica modelli o immagini: aggiungerli in `tools/pacco-cose.json`.
- **La prova generale** (`riscalda()` in `main.js`): la prima volta in una stanza, dietro la schermata del caricamento, la scheda video
  prepara tutto: anche le cose nascoste, le armi, e quello che la stanza mette in scena con `obj.prova()` (Lucidus: tutti i nemici,
  i robot, una voragine, un reparto per tipo; il mondo fuori: gli scoppi). Senza, ogni cosa nuova fermava il gioco la prima volta
  che compariva. Un nemico o un'arma nuovi: metterli in `prova()`. Con `?auto&caldo` la console dice quanto ci mette.
- **Gli shader** (`kaoss3d/grafica.js`): un passaggio in più dopo la stanza. Nebbia bassa che si muove e prende la luce, l'aria che
  si accende attorno alle lampade, la luce che rimbalza sulle cose vicine, ombre negli angoli, pavimenti che riflettono, colori da
  pellicola. Quanto, stanza per stanza: `ZONE` e `ARIA`. In piazza e in città le lampade sono quelle di `citta.aloni`. Quando si
  accendono passa una riga (`svela()`): di qua dopo, di là prima. Se il gioco rallenta toglie i riflessi, poi le ombre, poi abbassa
  i pixel, ma **non si spegne mai da sola**. Il Fanciullo si disegna da sé e non li usa.
- **Lucidus vestito** (`kaoss3d/lucidus-vesti.js`): solo per chi ha il pacchetto. Ruggine, graffi, polvere, intonaco che si stacca:
  una mano sopra ai materiali che ci sono già, secondo la materia (`TIPI`). Un materiale nuovo di Lucidus: aggiungerlo a `VE.vesti`.
- La scelta sta in `localStorage`: `kaoss/pacco`, `kaoss/grafica` (`si` / `no`). Per rivedere il fattorino: cancellarle.

### 29 dicembre 2026: nome e lingua, passi, armi, pavimento

- **Nome e lingua** (`lingua.js`, in tutte le pagine): il giocatore scrive il nome e sceglie italiano o inglese dal menu di
  qualsiasi gioco (la sfera rossa, il menu del 3D, «it / en» nel sito classico). Restano in `localStorage` (`eb/nome`,
  `cosmo_lang`) e valgono ovunque. I dizionari sono in `lingue/en-*.js`: **ogni scritta nuova va aggiunta** con
  `node tools/lingue.mjs [gruppo] [file]` (elenca quelle che mancano) e `--metti tradotte.en frasi.txt`. Restano in italiano
  apposta libri, racconti, canzoni, video e i testi sui muri. Se cambia un dizionario si alza il `?v=` di `lingua.js`.
- **I passi** (`kaoss3d/passi.js`): suoni calcolati al volo per ogni pavimento (`SUPERFICI`), cadenza legata alla velocità, più
  bassi di prima. Volume nelle opzioni del 3D. `node tools/prova-passi.mjs uscita.wav` li fa ascoltare tutti.
- **Le armi restano dove le prendi**: quelle di Lucidus in Lucidus, quelle del mondo fuori nel mondo fuori. Gira ovunque solo la
  pistola occhio. Il fattorino prepara anche animazioni e spari, così la prima volta che si sfodera non c'è lo scatto.
- **Il pavimento di Lucidus** si richiude da solo in dieci secondi, a cominciare dai bordi del buco.
- **Il cartello** «ti conviene scaricare» compare al mondo esterno e in ascensore a chi ha detto no al fattorino.
- **Il fattorino** cammina da dove sta: non sparisce e non ricompare più.

### 31 dicembre 2026: il coniglio sul telefono, l'inglese dappertutto

- **La 07 in piedi** (`liminal/storia.js`): col telefono dritto il coniglio resta in mezzo e scorrendo gli corre incontro il mondo
  (`stretto`, `via`). Prima attraversava lui il quadro e finiva contro il bordo destro. In orizzontale e sul computer è come prima.
- **L'inglese dove mancava**: la descrizione di liminal.exe (si traduce intera e poi si spezza in parole), il montatore e il suo
  telecomando, Sandpay, il Subconscio (non il testo del libro), le pagine legali di Lucidus. Dizionario nuovo: `lingue/en-altre.js`,
  gruppo `altre` di `tools/lingue.mjs`. Il punto interrogativo ha già il concept in due lingue; le sue definizioni restano italiane.
- **`Profilo.originale(el)`**: il testo italiano di un elemento già tradotto, per il codice che riconosce una scheda dal titolo.

### Punkman: un cartone anni ottanta andato a male

- **Pronto prima di cominciare.** `scalda()` in `gioco3.js` compila e manda alla scheda video tutto quello che si vedrà: i sette
  mostri, la paura, la mascella, i bocconi. Le pelli del livello dopo si dipingono mentre c'è il titolo (`anticipa()` in `mondo.js`).
- **Il cambio di livello non ferma più il gioco.** L'ombra dei muri sfumata un muro alla volta costava fino a tre secondi ai
  livelli grandi: adesso è un tratto solo.
- **Animazioni lisce.** I mostri hanno ginocchia, gomiti e due falde del cappotto che seguono le gambe. Niente più pose «a due»,
  immagine che trema e pellicola che salta: sembravano un gioco lento. I denti si fanno piccoli quando ci passa un mostro.
- **Il titolo sta su una riga sola** (`inRiga()`): se è più largo dello schermo si rimpicciolisce tutto insieme.

`kaoss3d/punkman/ottanta.js` è lo stile: nove tavolozze malate (`PAL`), l'inchiostro, il tratteggio inciso, i muri storti che
respirano, la pellicola fuori registro (`Pellicola`). `mondo.js` fa
molari, occhi, carne incisa e un cielo che è l'interno di una bocca; in `nemici.js` le teste sono occhi che si aprono a metà.

### La Spiaggia Onirica: lo shader, le figure, il combattimento

- `fondale.js` (WebGL2): cielo con la luna, mare, battigia, sabbia con il rilievo del vento, fino a dodici luci vere, nebbia,
  alone. `#cv` disegna solo le figure su un foglio trasparente e lo shader ce lo incolla sopra. La sabbia si cuoce una volta
  sola. Senza WebGL2, o con `?vetro=0`, dipinge `beach.js` come prima.
- `figure.js`: tutte le figure, controluce (l'orlo acceso è la stessa forma disegnata due volte). I ragni piantano le zampe, i
  bagnanti hanno le ginocchia, la sciarpa resta indietro. Qui stanno anche i luoghi in fondo alla riva e i relitti.
- `arena.js`: tre fendenti di fila, il terzo gira tutto attorno; **scatto** (maiusc, clic destro o il tasto sul telefono);
  l'occhio avvisa prima di piombare; nessuno passa attraverso nessuno. Il tempo si legge dalle **candele** (una al secondo) e dalla
  luna che si spegne: al buio arriva il guardiano.
- Ogni tavolo cambia il cielo: quadrante senza lancette, quattro lune, luna rosa, aurora, l'occhio rosso.
- **Le cose si accendono e si toccano.** La cosa più vicina (i tavoli con la loro sedia, la donna, la testa, il lampione, le cabine,
  la porta, l'ombrellone, la mano) si illumina con una targhetta sopra: un clic, un tocco o E e funziona. Se è lontana ci va lui da
  solo e poi la usa; un tocco sulla sabbia lo fa camminare fin lì. Tutto in `game.js`: `cosa()`, `sotto()`, `usa()`, `tocca()`.
- **Il telefono** ha comandi suoi, `dita.js`: levetta a sinistra, spada grande a destra (tenuta premuta mira da sola, trascinata
  mira dove dici tu), scatto, i poteri in arco. Lo schermo è pieno sia in verticale sia in orizzontale (`fin` in `game.js`).
- **Chi muore resta morto.** Ogni tavolo ha un numero chiuso di creature, a branchi (`BRANCHI` in `arena.js`: da dieci a quindici in
  tutto); in alto c'è scritto quante ne restano. Se le finisci prima, il tempo corre e il guardiano arriva in anticipo.
- **La velocità** (in cima ad `arena.js`): tu cammini a 230 (`TU`), le creature vanno da 54 a 172 e ogni tavolo è più svelto di quello
  prima (`PASSO`). Da vicino si tirano indietro, una riga rossa dice dove andranno, e **affondano** (`AFFONDI`): scansati, e mentre
  riprendono fiato colpisci. Colpirle mentre prendono la mira le ferma. I guardiani si liberano dal tempo fermo e dall'amore dopo
  quattro secondi. `node tools/prova-spiaggia.mjs` misura la difficoltà con un giocatore finto.
- `node spiaggia/_arena-test.js` gioca tutta la spiaggia senza browser.

### GODKILLER, La Fornace: la luce vera

- `godkiller-fornace/src/render/luce.js` (WebGL2): il gioco disegna pavimento e personaggi a luce piena, poi lo shader calcola per
  ogni punto quali lampade lo vedono, camminando su una mappa delle distanze dai muri (porte chiuse e arredi alti compresi). Lo
  stesso conto dice cosa vede il giocatore. Le guardie hanno la torcia: il fascio è quello che vedono.
- I muri si alzano in prospettiva dal centro dello schermo. Quello che fa luce da sé (proiettili, segni, mirino) va sulla tela
  `sopra`. Bagliore, colpi e glitch sono l'ultimo passaggio. Senza WebGL2, o con `?luce=0`, tornano `lighting.js` e `post.js`.
- La nave tra un contratto e l'altro è ridisegnata (`disegnaNave` in `nave.js`). Se i fotogrammi arrivano tardi la definizione
  scende da sola. Per le prove: `GK.parti('c3')` entra in un contratto, `GK.stato()` dà lo stato.

### Lucidus: si combatte come nel mondo fuori

Nell'ascensore dell'hotel Lucidus è il **bottone 1**, il fanciullo il 2. Il labirinto usa lo stesso motore del mondo fuori
(`kaoss3d/notte04/giocatore.js`): corsa, doppio salto, scatto (mentre scatti non ti colpiscono), stessi tasti sul computer e
sul telefono. Cambiano solo i numeri: `confini`, `marcia` (nei corridoi si va più piano) e `tetto`.

- **Le armi**: pistola, mitra e fucile subito in mano (`TRE` in `gioco2.js`). La pistola non finisce i colpi; le altre sì.
- **Le mani**: le stesse di fuori, nere. La torcia sta davanti alle mani e le armi hanno i riflessi di
  `notte04/riflessi.js`, solo loro: il supermercato resta buio.
- **Salire**: sacchi e vedetta hanno un'altezza vera (`terreno` in `gioco2.js`), ci si salta sopra; le buche si saltano.
- I nemici vanno il 35% più svelti di prima, perché adesso corri anche tu.
- Chi aveva comprato lo sblocco della pistola si ritrova la katana.

### Il fanciullo: un cartone del 1963, si gioca a nascondino

`kaoss3d/gioco1.js` è il gioco, `kaoss3d/cartone/` tutto il resto. Rifatto da zero: niente modelli scaricati, niente foto,
niente Blender. Tutto è disegnato dal codice e pesa circa 400 KB. Le versioni di prima sono in `cestino/fanciullo-*` (l'ultima, quella
realistica, in `cestino/fanciullo-realistico/`, coi suoi modelli e gli attrezzi per rifarli).

**Come si gioca.** Lui sta davanti alla TANA, girato verso il muro, e conta. Tu, alto un dito, cerchi i conigli bianchi che ha
nascosto: ti seguono in fila. Quando li hai tutti corri alla tana: *tana libera tutti*, e si va nella stanza dopo. Se ti vede
ti insegue, se ti prende perdi una delle tre vite. L'occhio in alto è quanto ti sta vedendo. Sotto i tavoli ci passa gattonando,
sui mobili ci salta, quello che è fragile lo sfonda. Sotto i mobili bassi non ci sta: infila il braccio, e la mano si schiva o si
punge. Chi corre fa rumore, chi fa cadere un vaso di più. Ogni quattro stanze la casa è tutta nera, disegnata
col gesso. Quanto è difficile la stanza `n` lo dice `difficile(n)` in `gioco1.js`.

- **La mano** (`cartone/tratto.js`): la scena si disegna una volta a colori piatti (`guazzo`: tre toni, tondi di luce, un'ombra
  di sbieco fatta una volta sola). Ogni faccia ha un numero, scritto nell'alfa; nell'ultimo passaggio (`creaInchiostro`), dove
  due numeri diversi si toccano, passa la penna. Trema otto volte al secondo, il colore è stampato un po' storto, e sul nero il
  segno è bianco, come nel bambino. Questa zona non usa i filtri del sito: `disegna()` in `gioco1.js`, chiamato da `main.js`.
- **I mobili e le stanze** (`cartone/mobili.js`): ogni mobile è una funzione in `M`. Costruisce sul `Foglio`, dice quanto spazio
  occupa (`solido`) e dove ci si nasconde un coniglio (`posto`). I colori sono in `TAVOLE`, la disposizione in `STANZE`.
- **Niente si infila in niente** (`cartone/urti.js`): mentre la stanza nasce, ogni pezzo è provato contro gli altri e contro i
  muri, triangolo per triangolo. Se tocca si sposta; se non ci sta non si mette. Se aggiungi un mobile non devi fare niente.
- **Lui** è in tre file. `cartone/lui.js` è il corpo: niente animazioni registrate, ogni fotogramma decide dove stanno piedi e mani
  (si piantano dove c'è posto e non scivolano) e il resto va dietro; braccia e gambe sono tubi di gomma che girano attorno agli
  spigoli. I gesti sono in `GESTI`. `cartone/mente.js` è quello che fa: conta, gira, guarda, spia, sente, insegue, afferra, infila,
  martella, salta, sfonda. Lo stesso corpo, piccolo, sta nella soglia.
- **Lo spazio** (`cartone/spazio.js`): dai triangoli veri dei mobili fa una griglia 3D con la distanza dalla cosa più vicina. Da lì si
  sa se una mano ci sta, se si passa in piedi o solo gattonando, dove si salta, che cosa si rompe (`FRAGILI`).
- **Le cose** (`cartone/cose.js`): vasi, libri, sedie, barattoli hanno un peso. Si spostano, si ribaltano, cadono, il vetro si rompe.
  In `mobili.js` una cosa sciolta si fa con `B.cosa(nome, peso, fn, { vetro: 1 })`. Finché nessuno le tocca non costano niente.
- **La fisica** (`cartone/fisica.js`) sono scatole: camminare, salire, il rampino, se lui ti vede, da che parte passa.
- **Chi c'è** (`cartone/gente.js`): il topo ruba i conigli, lo scarafaggio ti fa scivolare, la mosca spinge, il ragno
  cade dal soffitto. Nessuno muore: si schiacciano e tornano.
- **In mano**: stuzzicadenti, rampino, buco portatile (ci casca lui; se ci caschi tu piovi dal soffitto da un'altra parte).
- **La soglia** (`cartone/soglia.js`): la camera rotta sul mare. La casa di bambola ha dentro gli stessi mobili, piccoli.
- **La banda** (`cartone/banda.js`): contrabbasso, vibrafono, spazzole e tromba, sintetizzati. A ogni passo una nota.
- **I cartelli** (`cartone/cartelli.js`): i titoli delle stanze e le parole gridate. Caratteri Boogaloo e Ranchers (licenza OFL).
- Quello che dice sta in `cartone/frasi.js`. Il record è in `localStorage`, segnato col gesso sul muro.
- Dalla console: `__cartone` (`inizia()`, `prossima()`, `vinci()`, `livello`, `V` sei tu, `LU` è lui).

### Tu sei una sagoma nera: le mani e il corpo

In tutto il sito 3D le mani sono **una sfera e cinque dita**, nere, senza braccia. Un modello solo:

- `kaoss3d/stanze/sagome.js`: la forma (la sfera, le dita a tre falangi). `kaoss3d/stanze/braccia.js`: le ossa e le pose
  (`MANO`, `RIPOSO`, `creaBraccio(lato)`).
- `kaoss3d/stanze/nero.js`: la materia. Nero pieno e un filo di luce sul bordo, che stacca un dito dall'altro. Non usa le
  luci della stanza: costa quasi niente. La usano anche il corpo e i mostri di Punkman. Nel fanciullo
  (`inchiostroP`) è nero piatto e il segno attorno a ogni dito lo passa la penna.
- `kaoss3d/guanto.js` le mette sulle armi (dice solo dove stringono: i segnaposto `manoArma` e `manoPistola`),
  `kaoss3d/mischia.js` sui pugni, `gioco3.js` sui denti da raccogliere.
- `kaoss3d/corpo.js`: il corpo che vedi guardando in giù, nero anche lui.

Le mani di prima sono in `cestino/mani-fasciate/` e `cestino/mani-vecchie/`, il corpo col cappotto in `cestino/corpo-cappotto/`.

### Le armi in tutto il museo, e la patina

- `kaoss3d/ovunque.js`: in ogni stanza si prende un'arma (X, o il tasto in basso sul telefono) e si ripone. Tutto quello
  che vive si può uccidere (`bestia()` in `bestie.js`), e dopo un po' torna. Le armi vinte nei giochi restano
  (`localStorage` `kaoss/arsenale`). L'occhio si vince solo prendendo la prima antenna del mondo fuori (`kaoss/occhio`). Le stanze possono dire la loro: `volanti()` i bersagli, `arsenale(k)` quali armi ci
  sono, `pelleArmi()` come sono fatte.
- Nel fanciullo le armi non entrano: lì si usa quello che si ha in mano. Chi è lungo o alto (la lumaca della reception, i pinguini)
  ha più bersagli e una vita sola: `parti` in `bestia()`.
- **Le porte**: chiuse, un clic e si entra, anche da lontano (`porta: true` in `interact`, `ctx.entra(id)`). Sul telefono
  si tocca la cosa, senza targhette (`tocca()` in `kaoss3d/comandi.js`).
- `kaoss3d/patina.js`: sporco, colature, umido per terra, sopra i materiali delle stanze del museo. Le quantità per
  stanza stanno in `ZONE` in cima al file.

### La piazza: l'atrio del sito 3D, da qui parte tutto

L'atrio è **una piazza che è un occhio** (`kaoss3d/piazza.js`): notte, pioggia, pietra bagnata; il pavimento si apre a iride
attorno a una buca, e nella buca c'è l'occhio vero, che si solleva per vedere chi arriva. Le versioni di prima stanno in
`cestino/hangar-3d/`, `cestino/piazza-di-prima/` e `cestino/piazza-del-vortice/`. Usa lo stesso motore del mondo fuori
(`kaoss3d/notte04/`), con `creaLuce(hi, { orrore: 1 })` e `creaCitta(..., { scena })`.

- **Il cielo** (`piazza/cielo.js`) è uno schermo fatto di lettere. Dietro all'hotel c'è Charles, enorme, nel cappuccio: la
  testa ti segue, gli occhi si accendono, la luce gli gira addosso. Ogni tanto il cielo si corrompe e al suo posto si apre
  un occhio largo come la piazza (in fondo alla pupilla c'è lui) o una bocca (in gola c'è l'occhio). Niente vortici.
  Occhio e bocca sono formule; Charles sono due immagini piccole, `charles.webp` (il colore) e `charles-rilievo.webp`
  (quanto sporge), rifatte da `tools/cielo-charles/` partendo dalla testa 3D di `audio/faccia`.
- **Il video in cielo**: quando i video partono sul muro degli schermi, lo stesso video prende tutto il cielo al posto di
  Charles; se torni indietro, torna lui (`alCielo()` in `piazza.js`, distanze `PARTE` e `SMETTE`). Lo spot di liminal passa
  dalle lettere; YouTube sta in un riquadro dietro alla tela (`schermi.js`, opzione `cielo`). Sul telefono i video accesi
  insieme restano due: il cielo e lo schermo grande.
- **L'occhio** (`piazza/buca.js`): si può uccidere come tutto il resto.
- **Il verde** (`piazza/verde.js`): gli alberi rossi in cerchio, con le radici che finiscono nella buca, gli arbusti tosati
  con gli occhi dentro, i rovi nelle aiuole.
- **Le porte** I–VI sono chiuse: un clic e si entra. Ognuna ha il suo palazzo: la cucina con le posate alte come il muro, la
  radio con le torri di casse, il cinema, l'osservatorio, l'hotel sotto gli schermi, la mostra. Le posizioni stanno in `POSTI`.
- **Le luci** sono poche e sfarfallano, ognuna per conto suo (`uTremi` in `notte04/luce.js`).
- **Il muro degli schermi**: tutti con lo stesso video e un audio solo (quello grande). Da lontano la neve;
  a 36 m (più o meno dopo l'occhio per terra, andando verso l'hotel) lo spot dell'occhio di liminal.exe (`spot.js`, un solo `<video>`); quando finisce, YouTube a giro (`VIDEO_MURO`).
- **La metro**: le scale LIMINAL a sud scendono davvero; accanto la mappa, che si tocca fermata per fermata. Sul treno si sale
  anche senza biglietto.
- **I manifesti** (`piazza/manifesti.js`): in due file corte ai lati della via, ognuno porta in un pezzo del sito. Per
  aggiungerne uno: una riga in `MANIFESTI` e un posto nelle file di `piazza.js`.
- **Chi ci gira** (`piazza/vita.js` dice dove vanno, `piazza/creature.js` come sono fatti): solo sagome nere — l'uomo con
  la valigia, la donna, il vecchio col bastone, la cappa vuota. Se spari si fermano e ti guardano; uccise, si sciolgono in
  fumo d'inchiostro, e più tardi ne arriva un'altra da lontano. I conigli stanno seduti davanti agli schermi, le lumache col
  berretto strisciano sui bordi. Le forme le scolpisce `piazza/scolpisci.mjs` e stanno in `piazza/creature.bin`:
  `node kaoss3d/piazza/scolpisci.mjs <cartella con meshoptimizer> [lumaca,coniglio,…]`.
- `kaoss3d/corridoio.js` (l'atrio ancora prima) resta solo perché la cucina usa `muroCurato`.

### L'atrio di prima (corridoio.js)

Il sito 3D (`radio-kaoss.html`) comincia nell'**atrio** (prima `kaoss3d/corridoio.js`, ora la piazza qui sopra),
non più nella sala di Radio KaOsS. È l'ingresso di una stazione della metro
abbandonata diventata museo dell'orrore: tornelli e il cartello MUSEO DELLE STANZE,
piastrelle, volta a botte con le costole di ferro, colonne, cavi.

- **Gli schermi** stile Lucidus passano i video del muro di TV del sito, uno alla volta.
- **La scritta** «anche i conigli hanno le ali» sui muri e nella lunetta in fondo.
- **Il banchetto**: tavola lunga di organi, sedie rovesciate, candelabri, e sopra
  il lampadario di marionette impiccate che dondolano. A capotavola l'ospite con la
  maschera da coniglio, che gira la testa verso di te.
- **I trofei**: teste di coniglio alate sugli scudi, una teca con un coniglio alato intero.
- **I cadaveri** che emergono dal pavimento con radici e filamenti; ragni, ragnatele,
  lumache, inchiostro colato.
- **Le porte** delle stanze restano, con cornici di pietra e neon: chi sono, radio kaoss,
  visual, cosmo, illustrazioni, e la porta d'albergo del codice in fondo.
- **In fondo le scale** scendono alla stazione LIMINAL (`kaoss3d/metro.js`): ci cammini
  sopra o le tocchi. Risalendo torni in cima alle scale.
- **Radio KaOsS** è una stanza come le altre: si entra con la schermata di caricamento
  (`?stanza=sala`). Il tutorial generale si fa nell'atrio.
- **I modelli rifiniti**: i trofei hanno lo scudo sagomato col bordo d'ottone, il collare di
  pelo, la testa con guance, occhi di vetro, palpebre, orecchie col dentro rosa (a volte una
  piegata), baffi e denti; le ali in tre file di piume. Le marionette hanno la testa di porcellana
  crepata coi capelli, il cappio, la gorgiera, il corsetto coi lacci, la gonna a pieghe strappata,
  gli snodi a sfera, le mani con le dita, le scarpe. L'ospite è seduto su un trono gotico, in frac
  col tovagliolo macchiato, guanti bianchi, forchetta e coltello in mano, la maschera da coniglio
  col cilindro e le ali grandi dietro le spalle. La tavola ha i lembi della tovaglia a pieghe che
  colano sangue, sedie gotiche, piatti col sottopiatto d'ottone, posate, vino nei calici, organi
  più veri (il cuore con l'aorta, il cervello in due emisferi, i reni a fagiolo, gli occhi col
  nervo), il coniglio alato arrosto con la mela in bocca e i teschi-candeliere con la cera colata.
  I morti hanno il busto scavato con le costole, il teschio con la mascella aperta e i denti, le
  braccia magre e le mani a cinque dita ad artiglio, stracci e capelli. Sul telefono le curve
  hanno meno lati (`DETT`), per restare leggeri.
- **Il teletrasporto rapido** (menu → «vai a…», `kaoss3d/menu.js`): l'atrio, le porte I–VI
  (Radio KaOsS è la II) e la metro. Un tocco e sei lì.
- **La stanza Visual** (`kaoss3d/cinema.js`) è più leggera: meno luci e ombre, candele
  unite in una mesh sola, fiamme instanziate.

### Dalla hall al mondo esterno
Il vault della hall (`kaoss3d/hotel.js`) porta dritto fuori (`notte04/`), e da fuori si torna davanti al vault. Il bunker in mezzo (corridoio e sala degli schermi) è in `cestino/bunker-3d/`. Il cabinato di GODKILLER sta nella hall, nell'angolo tra la reception e il bar: `kaoss3d/cabinato-godkiller.js`.

### La metropolitana del sito 3D: la stazione LIMINAL

Prima la mappa della metro nel corridoio (`kaoss3d/corridoio.js`) ti spostava
e basta. Adesso una fermata toccata lì ti fa **scendere in stazione**
(`kaoss3d/metro.js`, `?stanza=metro`), con la fermata già scelta.

- **La stazione**: volta di cemento macchiato, piastrelle bianche sporche
  (fuga, crepe, la fascia rossa, colature, tag), graniglia con le gomme e le
  pozze che specchiano i neon (uno guasto), linea gialla coi bottoni, il
  binario nella trincea, le bocche delle gallerie ai due capi. I quadri del
  sito (`kaoss3d/opere/desktop/`) sono manifesti; il nome LIMINAL sui muri,
  due orologi che glitchano su 03:33, il tabellone a puntini arancio.
  Sulle panche le sagome nere che respirano; il controllore col fanale rosso
  si gira a guardarti.
- **Il gioco**: fermata sulla mappa grande (il biglietto non serve: la
  macchinetta vicino alle scale ne dà uno per ricordo), il treno arriva
  dal buio (faro, rombo, freni, scintille), apre le porte e la luce calda
  esce sulla banchina. Si sale camminando dentro la porta o toccandola. Se non
  sali, dopo 26 secondi riparte senza di te.
- **Il viaggio** (26 s): la stazione scivola via, la galleria (pezzi da 10 m
  instanced che si ripetono; la luce di ogni lampada passa sulla carrozza), poi
  una decina di secondi all'aperto, nelle terre: il cielo ocra e verde da tubo
  catodico (uno shader: le nuvole basse che passano, il bagliore intorno
  all'occhio), quattro file di monti per lato, piu' sbiaditi quanto piu' lontani,
  la terra secca; vicino i pali del telegrafo coi fili che vanno su e giu' e la
  recinzione, piu' in la' alberi morti, case sventrate (qualcuna con la luce
  accesa), tralicci, cartelloni coi quadri del sito e ogni tanto una sagoma nera
  in piedi nel campo che guarda il treno. A sinistra l'occhio al posto del sole,
  grande, che sbatte la palpebra e segue il treno; la sua luce entra dai
  finestrini e cade sui sedili, e ogni palo che passa ci fa la sua ombra. A
  destra, sull'orizzonte, il carro armato e la lumaca che quasi tengono il passo.
  La nebbia della scena, all'aperto, diventa la foschia ocra (stessa nebbia,
  cambia solo colore e densita'). Poi di nuovo il buio, i freni, il bianco: sei
  nella stanza scelta. Il treno resta fermo, e' il mondo che si muove.
- **La carrozza, dentro**: i sedili uno per persona, imbottiti, con la moquette
  verde petrolio a ghirigori; lo zoccolo d'acciaio e i braccioli; il pavimento di
  gomma a bolli con la striscia gialla davanti alle porte; le ante con il vetro
  (ci si vede fuori); le cornici di gomma dei finestrini; il soffitto con la
  griglia dell'aria; sopra ogni porta il display a puntini con la prossima
  fermata che scorre; le testate con la porta per la carrozza dopo (dal vetro, la
  luce calda e una sagoma) o della cabina, l'estintore, il freno d'emergenza.
- Le scale (`↑ USCITA`) tornano al corridoio. Suoni sintetizzati: l'ambiente
  `metro` in `kaoss3d/suoni.js`, il treno, le porte e la stampante in `metro.js`.

**Il rumore marrone nei neri pieni** (tutto il sito 3D): la grana del filtro
film portava appena sotto lo zero i pixel neri, e il filtro VHS dopo faceva
`pow()` di un negativo (NaN). Nei neri assoluti usciva un tappeto di rumore
marrone (si vedeva anche nel cinema). Ora i due filtri non scendono mai sotto
lo zero (`kaoss3d/main.js`).

### Radio KaOsS live: la bocca

`RadioKaoSs/volto.js` mette in sovrimpressione (mix-blend-mode screen) la bocca
di codice di liminal.exe, grande al centro, che canta sulle sillabe della
voce (non sul volume). Ogni 15-25 s — prima se la musica esplode — si
spalanca, dalla gola sale l'occhio e la camera lo inquadra (pupilla coi bassi,
battiti, sguardo a scatti), poi esce e reinquadra la bocca. Usa la pittura di
`liminal/bocca.js` (`LiminalBocca.pittura`). Il volto non si spegne.

Oltre all'occhio, sui colpi forti la bocca si **trasmuta** glifo per glifo in una
figura (`RadioKaoSs/figure.js`, dipinte a formule nello stesso stile): il ragno
sulla tela, le sagome nere con la testa a lampadina che ballano, le sagome con
la testa a margherita che ballano, la lumaca, il carro armato, il coniglio, la
margherita. Hanno il dettaglio fine delle labbra (quattro simboli per casella).
Il volto e' leggero solo su un telefono debole: la connessione lenta, che `app.js`
conta come «low-end», non abbassa piu' la risoluzione.
Ognuna si muove col ritmo (i passi di ballo e il salto sui colpi, le zampe del
ragno e la tela che vibra, le antenne che si ritirano, il cannone che rincula e
fuma, il coniglio che salta, il petalo che cade); dopo
qualche secondo torna bocca. Le immagini, i video e la webcam di `app.js` restano
dietro ma spenti: si vedono **solo nei glitch**, a lampi, a fette, spostati
(`body.rk-buio` / `body.rk-lampo`). La scritta RADIO KAOSS resta sempre sopra.

**Il tempo e le scomposizioni.** Il volto ha un suo analizzatore, rapido, attaccato
allo stesso suono: i colpi si trovano dal flusso dello spettro (cassa e resto),
con una soglia che si adatta al pezzo; la battuta si stima dagli intervalli fra i
colpi, e il passo del ballo avanza di uno a battuta riallineandosi sui colpi. Il
*drop* (l'energia che esplode) cambia passo ai ballerini e fa scattare un passaggio.
I passaggi (bocca → figura, figura → figura, figura → bocca) partono sul battere,
durano due o quattro battute e hanno undici modi di rompersi e ricomporsi:
esplosione in coriandoli, fette, pioggia, vortice, blocchi, caleidoscopio,
risucchio, zoom, onda, rivelazione a battute, dissolvenza. Mentre una figura balla,
sui colpi si scompone per mezza battuta e si ricompone. I ballerini hanno quattro
passi (braccia alternate, robot sul battere, salti insieme, onda a canone).
La bocca e' grande quasi da bordo a bordo. Le immagini dietro passano spesso, a
lampi, a colpi o per qualche battuta intera, sopra il volto col nero tolto (screen).

**Il corteo, la bocca che si muove, l'occhio che si sdoppia.** I ballerini non sono
piu' una figura: sono il corteo delle transizioni — sette sagome nere piene (bucano
anche la figura dietro, solo il contorno si accende) con la testa a lampadina e a
margherita alternate, che attraversano lo schermo ballando; dove sono passate la
cosa e' cambiata. Il coniglio e' bianco, il ragno nero (le zampe stanno sopra
l'addome: prima una ci finiva sotto). La bocca, sui colpi, fa una mossa per qualche
battuta: risata, ghigno storto, broncio, bacio, morso, mastica, urlo sul drop; e
dondola sempre un poco. L'occhio resta di piu', salta da un punto all'altro sui
colpi e si sdoppia in due o quattro, poi torna uno. A meta' di ogni ricomposizione
un lampo.

«La paura di finire» non c'è più: tolta da tutte le file (sito classico, museo,
radio del museo, galleria, Radio KaOsS) e dai file.

### montatore.exe: il telecomando dal telefono
`audio/telefono.js` (sul computer) e `audio/telecomando.html` (sul telefono).
- **Un tasto solo**: «telefono», in alto nel montatore. Si accende e mostra il QR; dalla seconda volta computer e telefono
  si ritrovano da soli (il codice resta su tutti e due). «cambia codice» toglie il comando a chi aveva il QR vecchio.
- **L'elenco dei comandi non è scritto da nessuna parte**: `telefono.js` lo legge dalla pagina del montatore (nomi, valori,
  minimi e massimi), quindi un comando nuovo arriva sul telefono da solo. Quello che resta solo sul computer sta in `FUORI`,
  col motivo. Per controllare: `MONTATORE.telefono.confronto()` nella console, `mancano` deve essere vuoto.
- **In tempo reale**: PeerJS fa trovare i due, poi si parlano direttamente. Parte solo quello che cambia, appena cambia. Un
  battito al secondo: se il computer tace il telefono lo dice, e si ricollega senza smettere mai di provare.
- Con due finestre del montatore aperte ne comanda una sola; quando si chiude subentra l'altra.
- Le conferme e i nomi da scrivere si chiedono sul telefono. Certe cose il browser le fa solo dopo un clic vero (il suono
  appena aperta la pagina, il secondo schermo): sul computer appare un cartello rosso da cliccare una volta.
- In locale il QR apre la pagina pubblicata su ebmaker.it, perché il telefono non vede il `localhost` del computer.

### Il sito alleggerito

Foto, canzoni, video e gif ricompressi con gli **stessi nomi e formati**
(nessun riferimento cambiato): canzoni a 128k, tg e spot a 96k, video in H.264
(alcuni erano HEVC e Firefox non li apriva), gif a 480 px e 12 fps, png a 256
colori dove non c'è trasparenza morbida, foto al massimo a 1920 px. Circa
−440 MB. Gli originali restano nella storia di git.

### Atrio 3D · scale all'ingresso, hotel in fondo
- Le scale della metro ora sono all'ingresso, alle spalle di chi arriva; in fondo, al centro, la porta V dell'hotel (Codice).
- Tolte la porta «torna a liminal.exe», il link in alto a sinistra (si esce dal menu), il padrone di casa (resta il trono vuoto), il coniglio in teca e il coniglio alato del reperto 2 (ora un cervello); i trofei sui muri non hanno più le ali.
- Sui corpi che emergono: «?» al passaggio, «!» al clic.
- Sopra ogni porta, oltre all'EXIT, un simbolo al neon che dice cosa c'è dietro.
- Schermi più grandi, con cornice e alone; il ragno grande scende quando ti avvicini; le lampade sfarfallano a raffiche.
- Lumache (`kaoss3d/lumache.js`, scolpite da `kaoss3d/lumache/scolpisci.mjs` in `lumache.bin`): guscio e corpo sono **una pelle sola**, il guscio nasce dalla schiena e la carne gli risale attorno. Da lì viene anche la lumaca della reception dell'hotel. Quelle della piazza sono in `piazza/creature.bin`.
- Atrio: la cornice degli schermi sta dietro al vetro (prima copriva il video).
- Atrio: gli schermi hanno l'alone rosso (prima era blu, stonava col resto). I due schermi del muro di fondo sono grandi (3,5 × 2 m), occupano la parete ai lati della porta dell'hotel.
- Atrio: gli schermi hanno l'audio, leggero. Suona solo lo schermo più vicino (tutti passano lo stesso video, due insieme farebbero l'eco) e il volume sale avvicinandosi (`opt.audio` in `kaoss3d/schermi.js`). Gli schermi di Lucidus restano muti.
- Niente insegna sopra l'ingresso; il ragno grande che scendeva è stato tolto.
- Le scale della metro hanno una volta a botte piastrellata che scende coi gradini, con costole di ferro e tubi al neon che sfarfallano.
- Le porte di ritorno delle stanze (hotel, cinema, cucina, cameretta, mostra, scale della metro) dicono «ATRIO» / «torna nell'atrio».
- Schermi col video (schermi.js): un video non disponibile si salta al prossimo; finché il video non parte lo schermo mostra la neve, non il nero.
- liminal.exe: tornando dal sito classico non salta più in fondo. Niente nero né REW in fondo: dopo il crollo si torna in alto. La sezione dei quattro siti in fondo sfuma nel nero e la storia comincia lì, senza vuoto in mezzo.
- Sito classico: React 18.3.1 è dentro il sito (`sito/vendor/`), non più scaricato da unpkg.com. Se unpkg non risponde, il sito si vede lo stesso.
- Sito classico: sotto la home, «Lavori». Cinque schede, una per lavoro (Radio KaOsS grande, poi Memorie del Cosmo, Visual & AI, Codice e Illustrazioni). Ogni scheda ha l'immagine in bianco e nero che si colora al passaggio, il numero, il titolo e una riga; toccandola si va alla sezione. Il «lavori ↓» della home porta qui.
- Subconscio: «← Torna» riporta alla pagina da cui si è entrati, nel punto in cui si era, e non riavvia più liminal.exe. Il sito classico, prima di entrare, si segna la sezione (#bio o #interattivo). Solo se si arriva da fuori del sito si va a index.html.
