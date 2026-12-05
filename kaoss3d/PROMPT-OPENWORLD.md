# MEGA PROMPT — CURARE L'OPEN WORLD "FUORI" IN OGNI MINIMO DETTAGLIO

Incolla tutto questo come primo messaggio nella nuova sessione (cartella di lavoro: `portfolio/kaoss3d`).

---

Sei al lavoro su un sito 3D in three.js 0.160 (moduli ES, nessun bundler). Il mondo aperto si chiama **"fuori"** ed è un videogioco dentro il sito di un artista surrealista. Il tuo compito, per tutta la sessione e senza fermarti a chiedermi niente, è **rendere l'open world curato come un vero open world AAA-indie**: ogni strada, ogni muro, ogni angolo deve sembrare vissuto, coerente e pensato. Lavora a giri successivi. Dopo ogni giro guardi, giudichi con occhio severo e migliori. Decidi da solo e scrivi il perché nel PIANO.

## 0. Prima di toccare qualsiasi cosa (obbligatorio)
1. Leggi `kaoss3d/PIANO-SITO-3D.md` dall'inizio alla fine: ci sono la storia di tutto il progetto, le regole e il perché di ogni scelta.
2. Leggi `kaoss3d/PROMPT-STASERA.md` (il prompt della notte precedente): le sue regole valgono ancora.
3. Leggi per intero `fuori.js` (è grande, leggilo a pezzi), `edward.js`, `mondo.js`, `missioni.js`, `rovine.js`, e dai un'occhiata a `corpo.js`, `guerra.js`, `mischia.js` e `main.js`.
4. Avvia il server di prova (vedi §3) e **gira il mondo con gli occhi** prima di scrivere codice: fai screenshot di ogni zona e fatti una lista onesta di cosa fa schifo.

## 1. Regole che non si discutono
- **Niente commit.** Li faccio io.
- **I messaggi finali per me sono in italiano**, onesti: dimmi anche cosa è rimasto grezzo.
- **Non cancellare file.** Non toccare niente fuori da `kaoss3d/` e da `radio-kaoss.html`.
- **Prima di ogni modifica grossa fai un backup** del file nello scratchpad (es. `fuori.prima-XXX.js`).
- **Il telefono deve restare leggero:**
  - texture cotte su canvas creati con `document.createElement('canvas')`, mai con il registro `canvas()`;
  - `window.__texCache.ok` deve restare `true` e `__texCache.rotti` vuoto;
  - geometrie condivise, InstancedMesh o fusione nel "cantiere" (`add(geo, mat)`), pochissime luci vere (usa sprite-alone), meno effetti quando `!hi`;
  - obiettivo **≥ 40 fps** con la vista telefono 375×812 nelle zone più piene. Misuralo.
- **Telefono:** pochi bottoni, e mai testo che nomina tasti della tastiera.
- **Il menu Esc mette in pausa tutto.** I timer usano il `dt` dell'update, mai `setTimeout` (il menu sospende l'AudioContext).
- **Usa i sistemi che esistono già:** `corpo.js` (corpo/camera, `ctx.corpo.scuoti(k)`), `guerra.js` (armi), `mischia.js` (corpo a corpo), `mondo.js` (cantiere/costruzione), `missioni.js`.
- **Lucidus e fuori sono progetti separati:** non collegarli con nessun sistema. L'easter egg dello sportello resta com'è.
- **Voglio meccaniche di gioco e mondo, non consigli da "mercante"** su come vendere o monetizzare.
- Non mettere mai dati personali o email in richieste esterne.

## 2. Note tecniche (risparmiano ore)
- **Coordinate:**
  - il gruppo di fuori sta a Y mondo **-420**;
  - la valle Edward sta a quota locale `YE = -14`, quindi a livello occhi y mondo = **-432.4 + 1.7**.
- **Teletrasporto:** `__kaoss.viaggio.place([x,y,z], yaw, pitch)`. L'avanti è (-sin yaw, -cos yaw).
- **Oggetti di debug:**
  - `window.__kaoss`: scene, camera, viaggio, interact, ctx;
  - `window.__fuori`: bordi, ass (assedio), evento, iniziaOndata(), FE, RV, O, M, A, COVI, banditi, MV, LV;
  - inoltre `window.__case` e `window.__lucidus`.
- **Costruire nel cantiere:**
  - `add(geo, mat)` fonde la geometria e la sposta di `DY`; dentro il blocco Edward `DY = YE`, quindi le y sono relative al suolo della valle.
  - La geometria che non è un box va passata in `pulisci()`.
  - Helper:
    - `scatola(w,h,d,x,y,z,ry,rx,rz,uvScale)`
    - `cilindro(r0,r1,h,x,y,z,seg,rx,ry,rz)`
    - `sposta(geo,x,y,z,rx,ry,rz,sx,sy,sz)`
    - `tubo(points,r,seg,rs)`
    - `uvMondo`
- **Oggetti pronti:**
  - `auto(x,z,ry)`
  - `manif(x,y,z,ry,i,s)`
  - `cavo(a,b,cad)`
  - `pozza(x,z,s)`: usa la `terra()` assoluta, quindi va chiamata con `DY = 0`.
  - `mucchio`, `sagoma`, `edificio(...)`
- **Dati spaziali:**
  - `impronte` {x,z,w,d,c,s}: le sagome dei palazzi;
  - `colliders` {x,z,w,d}: **ogni oggetto in strada deve avere il suo collider**;
  - `EDWARD`: i rettangoli delle strade della valle;
  - `luciEdward`: posizioni che ricevono un alone.
- **Luce:** `emi` (HemisphereLight), `sole`, la miscela `inFab` dentro la fabbrica, la nebbia `nebbiaE`.
- **Particelle:** `E.emetti(pos,dir,n,vel,colori,spread)` con le palette in `COLORI`.
- **Sulla macchina non ci sono node né python.** Modifica con lo strumento Edit, oppure con perl (`perl -0pi -e`, o uno script nello scratchpad).
- **Mai un commento `//` in mezzo a una riga che continua:** rompe tutto il resto della riga.
- **Controllo sintassi dopo ogni giro:** nella pagina esegui `await import('/kaoss3d/FILE.js?chk='+Date.now())`. Mai su main.js.
- **Cache:** ricarica con `?stanza=fuori&v=N`, alzando N ogni volta.
- **Comandi da console utili nei test:**
  - immortale: `setInterval(()=>{__fuori.A.vita=100},100)`
  - ferma ondate ed eventi: `setInterval(()=>{__fuori.ass.T=999;__fuori.evento.T=999},500)`
- **Salvataggi:** all'inizio salva il contenuto delle chiavi `localStorage` che cominciano con `kaoss/`. **Alla fine rimettile esattamente com'erano** e togli quelle create dai test. Non toccare `kaoss/mani` e `kaoss/mani2`.

## 3. Server e prove
- Dalla cartella `portfolio` lancia `powershell -ExecutionPolicy Bypass -File server.ps1 -Port 8091 -NoOpen -Page sito.html` in background. Lancialo una volta sola.
- Apri nel browser interno `http://localhost:8091/radio-kaoss.html?stanza=fuori&v=1`.
- Dopo ogni giro:
  - screenshot delle zone toccate, sia da desktop sia da telefono (preset mobile, poi torna a desktop);
  - console senza errori nuovi;
  - fps misurati;
  - una riga nel PIANO.

## 3a. LE ULTIME RICHIESTE DELL'ARTISTA (vincolanti, parole sue riassunte)
"Tutto il sito come un open world fatto bene": ogni stanza, posto, cunicolo e via deve essere ricco di dettagli di una **città distopica cyberpunk**. Niente bug. Più zone, più curato.

- **LE QUEST ATTUALI VANNO TOLTE DEL TUTTO.**
  - Si tolgono i "lavori" di `missioni.js` (faro, schermo, nido, gigante): l'offerta del robot nel negozio, l'obiettivo in alto a sinistra, i segni sulla minimappa, la pagina "Lavori" del menu Esc, le bande LUOGO LIBERATO.
  - Si tolgono anche i loro pezzi nel mondo: centralina, ripetitori, bozzoli. Restano i **tombini** come stazioni e lo **sportello Lucidus**, che non sono quest. Il gigante della Edward resta come **boss da combattere**, senza lavoro intorno.
  - **Il robot gentile spiega solo questo:** bisogna difendersi, perché non c'è più pace nel mondo da quando **Dio è morto e l'occhio nel cielo è scomparso**. Nient'altro: niente lavori, niente incarichi.
  - **L'occhio nel cielo non deve esserci più:** se è ancora nel cielo o sopra la piazza, va tolto, e le frasi che lo nominano come presente vanno corrette.
  - Il senso del gioco è difendersi: ondate, margherite, robot, boss.
- **NIENTE IDEE DI INIZIATIVA PROPRIA.** Niente libri, quaderni, pagine o lettere da raccogliere, niente testi di lore inventati da leggere. Si fa solo quello che è scritto qui.
- **Ogni appartamento in cui si entra è un interno curato** (arredi, luce, oggetti) **e ha una piccola quest sua**, semplice e da giocare, non da leggere: un oggetto da trovare, una porta chiusa da aprire, un robot nascosto da abbattere, qualcosa da riparare, la cassaforte.
  - Tutti diversi: genera la varietà con tipi e semi, non a caso puro.
  - Verifica ogni tipo entrando a piedi, non solo col teletrasporto.
- **Le margherite e le loro ondate vengono spesso.** Già fatto il primo passo: evento ogni 70–110 s (il primo dopo 45 s), assedio ogni 140 s (il primo a 100 s), sciame da 9 (6 su telefono). Bilancia con giudizio, ma il mondo non deve mai stare fermo a lungo.
- **I palazzi non devono mai cascare né restare sospesi nel vuoto.**
  - `edificio()` affonda le fondamenta campionando 9 punti: verificalo su **tutti** i palazzi, anche corona, valle, bordi e rovine.
  - Fai un controllo automatico che lanci un raggio verso il basso dagli angoli di ogni impronta e annoti nel PIANO quanti palazzi erano sospesi prima e dopo.
- **La mappa deve essere distruttibile**, in modo sostenibile per il telefono:
  - muretti, auto, cassonetti, vetrine e insegne si rompono (pezzi, scintille, polvere);
  - alcune facciate perdono pezzi con le esplosioni (moduli che cadono, buchi che rivelano l'interno buio);
  - i ponti o passerelle possono crollare in momenti scriptati;
  - la distruzione resta salvata per area (vedi §3b).
  - Mai buchi nel terreno (§3b, punto 5b).
- **Giganti e boss mostruosi.** Oltre al gigante della Edward, altri boss giganti e mostruosi, coerenti col mondo (margherite, robot, fabbrica dei giganti). Ognuno ha arena, fasi, attacchi leggibili, punti deboli e una ricompensa.
  - Arrivano come parte della difesa (ondate, sirena), non come incarichi.
  - I giganti si vedono da lontano mentre camminano tra i palazzi (scala vera, passi che fanno tremare: `scuoti`).
- **Maxischermo:** già corretto (era largo 36 m e i palazzi dell'anello agli angoli ci entravano dentro: ora è largo 28 m e il bordo basso sta sopra i loro tetti). Fai lo stesso controllo su tutti gli altri schermi video: nessuno schermo deve compenetrare un muro, un tetto o un altro schermo.
- **Tetti percorribili** (obbligatorio, non facoltativo): si sale con le scale antincendio e si cammina sui tetti, con comignoli, antenne, serbatoi e parapetti.
- **Cyberpunk anche in movimento:** vapore che esce dai tombini, droni che passano fra i palazzi, insegne e luci che sfarfallano.
- **"Con la solita logica"**: tutte le regole del §1 valgono (telefono leggero, texture cotte, niente commit, PIANO aggiornato, salvataggi rimessi, Lucidus separato, sportello intatto).

## 3b. PRIORITÀ 1 — CARICAMENTO AD AREE (fuori E Lucidus)
Per essere leggeri, **sia l'open world "fuori" sia Lucidus devono caricare per aree**: si costruisce solo quello che sta intorno al giocatore. Questa è la prima cosa da fare, prima di aggiungere altro dettaglio, perché tutto il dettaglio nuovo dovrà entrare in questo sistema.

**Come deve funzionare:**
1. **Dividi il mondo in aree con un nome.**
   - In fuori:
     - città alta e vicoli;
     - piazza dei neon;
     - piazza del giudizio;
     - rampa;
     - valle Edward (strade e piazzale);
     - fabbrica dei giganti (interno);
     - rovine;
     - bordi della zona rossa.
   - In Lucidus: le sue zone, dopo aver letto `lucidus*.js`.
   - Ogni area ha un rettangolo (o un cerchio) e una funzione `costruisci()` che oggi è codice inline dentro `buildFuori`: va spezzato in funzioni per area.
2. **Ogni area costruisce tutto nel suo gruppo:** il suo cantiere fuso, i suoi collider, le sue impronte, le sue luci e i suoi aloni, i suoi oggetti interagibili, i suoi robot.
   - Quando si scarica, si fa `dispose()` di geometrie e materiali **propri**.
   - Le texture cotte condivise restano in cache: non vanno distrutte.
   - I collider e gli interagibili vengono tolti dalle liste globali.
3. **Isteresi:**
   - si carica entro un raggio R1 (per esempio 90 m dal bordo dell'area);
   - si scarica oltre un raggio R2 più grande (per esempio 140 m), così non si carica e scarica di continuo sul confine;
   - su telefono i raggi sono più piccoli.
4. **Niente schermata di caricamento e niente scatti.**
   - La costruzione è progressiva, a fette: una funzione generatrice con `yield` ogni pochi oggetti, con un budget di circa 4 ms per frame (2 ms su telefono), lavorato dentro l'update.
   - Usa il `dt` dell'update, mai `setTimeout`, e rispetta la pausa del menu Esc.
   - L'area dove nasce il giocatore si costruisce subito e per intero.
   - Le aree vicine si caricano prima che siano in vista: lo puoi prevedere dalla direzione in cui cammina.
5. **Sagome lontane:** quando un'area è scaricata, al suo posto resta una sagoma a bassissimo costo, così l'orizzonte non sparisce. Per esempio pochi box fusi con un materiale scuro sotto la nebbia, la ciminiera Edward, lo schermo gigante come piano emissivo.
5b. **MAI BUCHI PER TERRA, soprattutto in Lucidus (e anche in fuori).**
   - Il suolo non fa parte delle aree che si scaricano. Il terreno di base è uno strato sempre presente, continuo e leggero: un'unica mesh o pochi pezzi grandi, con la stessa texture e lo stesso colore del suolo vero.
   - Il dettaglio del suolo dell'area (lastre, asfalto, marciapiedi, decalcomanie) si appoggia sopra e può andare e venire. Sotto deve esserci **sempre** terra.
   - Nessun punto del mondo raggiungibile o visibile, nemmeno guardando lontano o dall'alto, deve mostrare il vuoto, il cielo sotto i piedi o fessure fra un'area e l'altra.
   - Le aree si sovrappongono di qualche metro sui confini.
   - Anche la fisica non deve mai perdere il pavimento: la quota del terreno (`terra()` o l'equivalente in Lucidus) resta valida ovunque, anche nelle aree scaricate, così il giocatore e i nemici non cadono.
   - **Verifica:**
     - dall'alto (camera alzata da console), fai screenshot di tutto il mondo durante i caricamenti e gli scarichi;
     - cammina sui confini fra aree;
     - controlla con un raycast verso il basso su una griglia di punti (per esempio ogni 4 m) che sotto ci sia sempre suolo. Annota il risultato nel PIANO.
6. **Lo stato sopravvive allo scarico:** teste raccolte, robot uccisi, porte aperte, cose costruite col cantiere (`mondo.js`), missioni, tombini. Si salva in una mappa per area e si riapplica al ricaricamento.
   - Le ondate dell'assedio e i robot che inseguono il giocatore non devono sparire perché un'area si scarica: tienili in un gruppo "vivi" separato.
7. **Lucidus e fuori restano progetti separati:** ognuno ha la sua implementazione nel suo file, senza moduli o sistemi in comune fra i due.
8. **Debug:**
   - in console, `window.__aree` mostra stato (caricata / in costruzione / scaricata), draw call e triangoli per area;
   - un tasto di debug, solo su desktop, mostra i confini delle aree.
9. **Verifica obbligatoria, da annotare nel PIANO:**
   - `renderer.info` (draw call, triangoli, geometrie, texture) e fps, **prima e dopo**, su desktop e su telefono;
   - attraversa tutto il mondo di corsa avanti e indietro tre volte: nessuno scatto visibile, nessun collider fantasma, nessun oggetto che resta a metà;
   - la memoria (`renderer.info.memory`) deve tornare giù quando si torna al punto di partenza.

## 4. Cosa voglio, zona per zona (ogni giro: guarda, elenca, sistema, riguarda)

### A. Lettura del mondo e coerenza
- Ogni zona ha un'identità visiva sua: palette, materiali, rumori e luce.
  - la città alta e i vicoli;
  - la piazza dei neon;
  - la piazza del giudizio con lo schermo gigante;
  - la rampa;
  - la valle Edward (strade operaie e piazzale);
  - la fabbrica dei giganti;
  - le rovine;
  - i bordi della zona rossa.
- I passaggi fra zone devono essere graduali: niente cambi bruschi di nebbia o di luce.
- Si deve sempre capire dove andare: punti di riferimento visibili da lontano (ciminiere, l'insegna EDWARD, lo schermo, le torri faro), strade che guidano l'occhio, luci che chiamano.

### B. Strade e marciapiedi, ovunque (non solo nella valle)
- Estendi alle strade della città alta il livello della valle Edward:
  - marciapiedi, cordoli, strisce, tombini;
  - auto parcheggiate con varietà (colori, rotte, senza ruote, bruciate);
  - cassonetti, sacchi e lampioni;
  - cavi tesi, manifesti, targhe delle vie;
  - pozzanghere che riflettono gli aloni.
- Aggiungi sporco ai piedi dei muri, crepe nell'asfalto, erbacce nelle fessure, foglie e carta trascinate dal vento (poche particelle, instanced).

### C. Facciate e palazzi
- **Le facciate non devono più sembrare tutte uguali:**
  - varianti di finestre (alcune accese, alcune rotte o murate, tende, vasi);
  - balconi, grondaie, pluviali, condizionatori, insegne di negozi chiusi;
  - saracinesche abbassate con graffiti, porte con il numero civico, citofoni.
- **Tetti:** parapetti, comignoli, antenne, serbatoi d'acqua, panni stesi. Se il costo è sostenibile, alcuni tetti diventano raggiungibili da scale antincendio.
- **Interni delle case dove si entra:** le pareti interne oggi usano la texture della facciata, con le finestre. Fai una texture da interno: intonaco, carta da parati rovinata, battiscopa, prese della luce. Aggiungi arredi diversi per ogni tipo di casa (bottega, covo hacker, appartamento, magazzino).
- **Nella valle:** almeno 4–6 palazzine con un piano terra visitabile (officina, mensa operaia, spogliatoio, ufficio del capoturno), coerenti con la storia della fabbrica dei giganti.

### D. La fabbrica Edward e il piazzale
- Rifinisci ancora:
  - percorsi leggibili fra le presse;
  - passerelle in quota percorribili;
  - suoni ambientali (presse lontane, gocce, ronzio dei neon) fatti con WebAudio leggero.
- **Piazzale:** il rimorchio si può aprire (dentro c'è qualcosa) e c'è un cancello che si chiude durante l'assedio.

### E. Vita del mondo
- **Ciclo di luce:** se c'è un ciclo giorno/sera, rifiniscilo. Se manca, fai almeno un tramonto lento, con le luci delle finestre che si accendono una alla volta.
- **Meteo** leggero e alternato: pioggia con le pozze che increspano, nebbia bassa nella valle, vento che muove i cavi e i panni.
- **Fauna surreale** coerente con il mondo, poca e leggera: piccioni-margherita, teste che rotolano, cose che ti guardano dalle finestre.
- **Robot:**
  - routine credibili (pattuglie, pause, robot che "dormono" in piedi, che riparano cose);
  - **i robot delle ondate devono smettere di camminare dritti:** dagli una navigazione semplice sulla griglia delle strade (punti di passaggio agli incroci), e fai sì che aggirino le recinzioni invece di bloccarsi.
- **Ripari e combattimento:** coperture sensate in strada (muretti, auto, container) e un banco armi dove migliorare l'arma con le teste di margherita, usando `guerra.js`.

### F. Suono e sensazione
- Passi diversi per materiale (asfalto, metallo, legno, acqua).
- Riverbero diverso dentro e fuori.
- Ambiente di zona che sfuma fra zone.
- Il colpo dell'arma che rimbomba nei vicoli.
- Usa `ctx.corpo.scuoti` con misura: un piccolo scossone per le presse vicine, per le esplosioni e per il boss che atterra.

### G. Minimappa, interazioni e testi
- **Minimappa:** deve riflettere le strade vere, con i nomi delle vie e i punti d'interesse scoperti.
- **Interazioni:**
  - ogni oggetto con cui si interagisce ha un'etichetta chiara;
  - su telefono si usa un solo bottone contestuale;
  - nessun testo nomina i tasti quando si è su telefono.
- **Frasi dei luoghi** (`say`): rileggile tutte. Tono poetico e surreale, coerente con i testi dell'artista nella pagina, mai banali né ripetute.

### H. Pulizia e solidità
- Nessun oggetto che fluttua o compenetra un muro, nessuna z-fighting visibile, nessun posto dove si resta incastrati.
- Fai un giro "da giocatore cattivo": salta contro gli angoli, entra ed esci dalle case di corsa, spara a tutto. Correggi quello che si rompe.
- Gestisci i collider in modo che non ci siano strade bloccate per sbaglio.
- **Prestazioni:**
  - unisci quello che si può unire e fai frustum culling per zone;
  - riduci i draw call (misurali con `renderer.info`, e annota il prima e il dopo nel PIANO);
  - su telefono la densità degli oggetti piccoli scende.

## 5. Ordine di lavoro consigliato
1. Giro di lettura: lista dei difetti per zona, scritta nel PIANO.
2. Prestazioni di base: misura fps e draw call per zona, così sai quanto margine hai.
2b. **Caricamento ad aree (§3b), prima in fuori, poi in Lucidus.** Tutto il dettaglio aggiunto dopo va costruito dentro le aree.
3. Strade e facciate della città alta (§B, §C).
4. Interni (§C).
5. Navigazione dei robot e ripari (§E).
6. Fabbrica e piazzale (§D).
7. Vita, meteo e suono (§E, §F).
8. Minimappa, testi e interazioni (§G).
9. Giro di pulizia e solidità (§H), poi di nuovo telefono e fps.
10. Ripeti giri di miglioramento finché resta tempo: ogni giro **guarda gli screenshot come un critico severo** e sistema le 5 cose più brutte.

## 6. Fine sessione
- Controlla la sintassi di tutti i file toccati, guarda la console e misura gli fps finali su desktop e telefono.
- Rimetti i salvataggi.
- Aggiorna il PIANO con: cosa è cambiato, perché, dove stanno i backup, cosa resta grezzo.
- Messaggio finale in italiano: onesto, con cosa ho adesso e cosa manca. Niente commit.
