# PROMPT — Orchestra 3D fatta bene + faccia che si muove (webcam e canzone)

Sei Opus. Hai libertà di progettare: qui sotto c'è la visione, il livello di qualità che voglio, i paletti e i criteri per dire «è fatto». Come arrivarci lo decidi tu. Leggi prima il codice che c'è e riusalo dove regge; riscrivi dove non regge.

Contesto: repo del portfolio di un artista (testi e commenti in italiano). L'utente scrive di fretta e vuole un risultato rifinito, non una bozza. Rispondigli in italiano, breve.
Regole: NON cancellare la sala disegnata (`audio/sala.js`) né la sala 3D attuale senza chiedere: la nuova convive e ha un interruttore. NON fare commit senza chiedere. Non toccare gli altri pezzi del montatore (regia, effetti voce `audio/voce-fx.js`, visual) se non per agganciarti. Lavora sul branch indicato dalla sessione.

---

## 1 · Dove siamo (leggi e guarda tu stesso, non fidarti di me)
Il **MONTATORE.EXE** (`audio/index.html`, aperto anche dal desktop del sito `desktop/index.html` → Visual Edit) ha una **sala 3D**: un teatro abbandonato con l'orchestra dei musicisti col bulbo oculare al posto della testa, che suona a tempo della musica. Sta in `audio/sala3d.js` (runtime three.js, si presenta come `sala.js`: `Sala3D.crea() → {disegna, inquadra, automatica, inquadraturaOra, rettSchermo, INQ}`), con il modello fatto in Blender in `audio/sala3d/blender/` (`costruisci.py`, `orchestra.py`, `strumenti.py`, `teatro.py`, `materiali.py`, `esporta.py`) ed esportato in `audio/sala3d/web/` (`sala.json`, `sala.glb` ~1,6 MB Draco, luci cotte `.webp`, `occhio.webp`). Le anteprime di cosa produce ora sono in `audio/sala3d/anteprime/` (guarda `prova-4-direttore.png`, `prova-4-campo.png`).

**Cosa fa schifo adesso (dal vivo e dalle anteprime):**
- I musicisti sono **marionette rigide**: busto a tubo, braccia a tubo, **mani e piedi a palline**, nessuna dita, nessuna vera mano sullo strumento, gambe dritte come pali. Sembrano manichini di plastica, non musicisti.
- La **testa è un bulbo fisso**: l'occhio guarda la camera, ma non c'è espressione, niente palpebre vere, niente vita. Tutti identici (stessa mesh, stessa posa base): effetto «clonati».
- L'**animazione è ripetitiva e finta**: archi che oscillano a sinusoide, il corpo non si carica, nessun respiro del busto, nessuna reazione tra musicisti, nessuna differenza tra pianissimo e fortissimo, il direttore batte un tempo generico.
- Le **mani non toccano davvero gli strumenti** (cinematica a due segmenti spalla-gomito-polso, senza dita, senza vincoli): archetto che attraversa il violino, mano sinistra che non preme le corde, fiati senza dita sui tasti/pistoni.
- Lo **schermo è un pannello verde** (chroma) che il sito riempie col video: va bene, resta.
- La **resa è piatta**: luci cotte statiche, poca profondità, niente polvere/atmosfera in movimento.

## 2 · Obiettivo (cosa voglio vedere)
Un'orchestra che **suona davvero**, in 3D, nel teatro abbandonato, a tempo dell'audio che entra nel montatore (canzone o live). Stile: **surreale-inquietante ma credibile** — gli occhi restano la firma, ma i corpi sono quelli di musicisti veri in frac, con peso, respiro, difetti, mani vere. Pensa a un'animazione stop-motion/claymation di alta fascia, non a un videogioco low-poly e non a un manichino.

Deve reggere: **30 fps su un portatile medio, 60 su uno buono**, in 1280×720 e in esportazione fotogramma per fotogramma (`audio/esporta.js` rifà il montaggio un frame alla volta: il rendering deve essere **deterministico dato il tempo**, niente stato nascosto che dipende dai frame saltati).

## 3 · L'ORCHESTRA — modello
Decidi tu il metodo (Blender + script Python come adesso, oppure altro), ma il risultato è un GLB (o più) leggero che il runtime carica dal «magazzino» (Cache Storage, vedi `Sala3D.scarica`, bump `VERS`).
- **Rig vero.** Ogni musicista ha uno scheletro (spina dorsale a 3+ segmenti, clavicole, spalla/braccio/avambraccio/mano, **dita** almeno pollice + 4 con 2-3 falangi, bacino, gambe con piede e caviglia, collo). Skinning con pesi puliti (niente candy-wrapper su gomito/spalla). **IK a runtime** per mani, piedi e testa (puoi precalcolare gli skin, ma i bersagli di mano si guidano con IK: mano sinistra sul manico, destra sull'archetto, ecc.).
- **Silhouette credibile.** Proporzioni umane stilizzate, frac con falde, camicia/colletto, scarpe vere, mani con dita e unghie appena accennate, capelli o niente capelli ma qualcosa sopra/intorno al bulbo (basta un'idea, non cento). **Varietà**: 6-10 varianti di corporatura/altezza/età/abito/scarpe/accessori (occhiali? fiocco? fazzoletto?) e variazioni di colore e usura del tessuto, assegnate a caso ma stabili (seed). Mai due uguali vicini.
- **L'occhio come testa** (la firma): bulbo con sclera venata, iride, pupilla, cornea lucida con riflesso, **palpebre** superiore e inferiore, sopracciglio/ciglia accennati, e un **muscolo-collo** che lo regge. Deve essere *espressivo*: stanco, concentrato, spalancato sui crescendo, socchiuso nei pianissimo, lacrimoso nei momenti dolci. Varianti di colore iride/vene/dimensione.
- **Strumenti con dettaglio vero.** Violini/viole/celli/contrabbassi con ponticello, cordiera, corde (si vedono), riccio, effe, cordiera; archetto con crine e tensione; fiati con pistoni/chiavi/ance; campana dei corni; arpa con corde; pianoforte con tastiera e martelletti visibili; percussioni (timpani con pelle che vibra, piatti, gran cassa, gong, marimba/xilofono, batteria). Leggii con spartiti (anche illeggibili, ma con pentagrammi che sembrano veri), sedie, podio.
- **Teatro.** Tieni quello che c'è (volta, colonne, intonaco scrostato, gradoni, palchi) e **migliora**: mattoni a vista dietro l'intonaco, travi cadute, polvere sospesa in volumetrico finto (sprite/particelle poche e economiche), fasci di luce dai buchi del soffitto, ragnatele, pozzanghere sul palco con riflessi (finti, cube/planar), qualche sedia rovesciata in platea. Non deve diventare pesante: il budget sta nei musicisti.
- **Budget**: ≤ 120k triangoli visibili in campo medio con LOD (3 livelli) e **istanze** dove possibile; textures atlas 2k max, KTX2/WebP; materiali PBR semplici (`MeshStandardMaterial` o custom leggero). Draco/meshopt ok. Un unico download iniziale ≤ ~8 MB (oggi 3,9 MB: puoi crescere, ma dichiara la cifra).

## 4 · L'ORCHESTRA — animazione (qui si decide se è bello o no)
Il segnale c'è già (`audio/ascolto.js`, `montatore.js`): bande basso/medi/acuti/colpi/voce, altezza della nota, energia, sezioni (intro/strofa/build/drop/break/rit), battito, kick/snare. La nuova animazione deve sembrare **suonata**, non «agitata».
- **Archi:** archettate vere — su/giù **a tempo** (cambio di direzione sul battere, lunghe sui pezzi lenti, brevi/staccate sui ritmici), la **mano destra** segue l'arco con polso che cede, il **braccio sinistro** scivola sul manico secondo l'altezza della nota (acuto = mano verso il ponticello), **dita che premono** sulle corde (anche solo credibili), vibrato quando la nota tiene. Archetto che **non attraversa** lo strumento: poggia sulla corda giusta. Sezioni sincronizzate con **scarto umano** (qualcuno in anticipo, qualcuno in ritardo di 20-60 ms), qualcuno che **guarda il direttore**, qualcuno lo spartito, qualcuno la camera.
- **Fiati:** inspirano prima dell'attacco (busto e spalle sollevati), guance/gola che si gonfiano, **dita sui tasti/pistoni** che seguono le note, campana che si alza sugli accenti, abbassano lo strumento in pausa e si asciugano la fronte.
- **Arpa/piano:** mani che scorrono/arpeggiano sui tasti/corde, **pedale** che si preme, testa che segue la mano.
- **Percussioni:** il colpo vero con **precarica**, impatto sul colpo audio (kick/snare → timpani e gran cassa, hi-hat → piatti), rimbalzo e vibrazione dello strumento colpito, **smorzo** con la mano. Il gong ondeggia e risuona.
- **Direttore:** la bacchetta fa il **tempo vero** (disegna 4/4 o 3/4 stimato dal BPM, il «battere» in basso), mano sinistra per dinamica ed entrate (indica una sezione prima che attacchi), corpo che si piega sul crescendo, sguardo che passa da una sezione all'altra, **capelli/frac che seguono il movimento** (secondary motion semplice).
- **Dinamica:** pianissimo = piccolo, raccolto, occhi socchiusi; fortissimo = busto in avanti, gesti larghi, sudore (shader), occhi spalancati. Break = tutti fermi, respiro, uno ti guarda. Drop = esplode tutto insieme.
- **Vita sotto:** respiro del busto sempre, piccoli spostamenti di peso sulla sedia, piedi che battono il tempo (alcuni), sbattere di palpebre a intervalli irregolari, **qualcuno sbaglia** (una nota, un attacco in ritardo) ogni tanto — pochissimo, ma c'è.
- **Reazioni alla musica del sito:** quando entra la voce o parla la bocca di Radio KaOsS (modo VOCE) gli occhi **si girano verso lo schermo**; sul colpo forte c'è un sussulto collettivo; sul silenzio tutti si fermano e guardano la camera.
- Mantieni **le stesse inquadrature e la stessa regia** di oggi (`INQ`, `automatica`), ma aggiungine di nuove: **primo piano delle mani** sul manico, **sopra la spalla** del direttore, **dal basso** sui corni, **dentro** la sezione degli archi con profondità di campo finta.

## 5 · LA FACCIA CHE SI MUOVE (nuova)
Voglio un **volto 3D fatto molto bene**, che si muove in tempo reale, usato in due modi:

**A · Modo VOCE — «copia la mia faccia che parla».** La **webcam** legge il mio volto e un avatar 3D lo copia in tempo reale: bocca (con le sillabe vere), mascella, labbra, sorriso, sopracciglia, palpebre e sbattimenti, **sguardo**, **rotazione della testa e inclinazione**, un poco di spalle. L'audio del microfono aiuta: se la webcam non vede la bocca o il tracking cade, la bocca continua per **lip-sync da audio** (visemi dal parlato). L'avatar può avere i miei effetti voce (`audio/voce-fx.js`: donna/bimbo/megafono/mostro…) e **cambia faccia** in linea con l'effetto (opzionale e carino: voce da mostro → faccia che si deforma).
**B · Modo MUSICA — «la faccia recita le parole della canzone».** Senza webcam (o con, come filtro): il volto **canta** le parole del brano. Le parole e i tempi vengono da `audio/parole.js` (testo ID3/USLT o incollato, allineato alle frasi di voce trovate dall'ascolto — righe, non parole singole: tu le **scomponi in sillabe/fonemi** con una regola per l'italiano (e un ripiego per l'inglese) e le distribuisci dentro la riga seguendo l'energia della voce che `ascolto.js` già misura). Bocca sui **visemi** giusti, mascella che segue l'ampiezza, **emozione** dal tipo di sezione (strofa calma, drop furioso, break fragile), testa che balla sul battito, occhi che reagiscono ai colpi. La faccia può stare al posto del bulbo dei musicisti (il **cantante**/solista davanti all'orchestra) oppure **a schermo grande** al posto/sopra la bocca di Radio KaOsS (`RadioKaoSs/volto.js`, `liminal/bocca.js`): proponi tu dove sta meglio e **fai che si possa scegliere** dal pannello.

### Il modello della faccia (qualità)
- **Non deve essere inquietante nel modo sbagliato** (uncanny): o è **stilizzata con una sua identità forte** (coerente col mondo del sito: occhi, scrostature, rosso/nero), o è **fotorealistica davvero** — niente via di mezzo plasticosa. Raccomando: **stilizzata ma con alta fedeltà di animazione**.
- Mesh topologicamente corretta per l'animazione (edge loop intorno a occhi e bocca), **52 blendshape ARKit** (eyeBlink L/R, eyeLook*, jaw*, mouth*, brow*, cheek*, nose*, tongueOut) **+ i 15 visemi** (sil, PP, FF, TH, DD, kk, CH, SS, nn, RR, aa, E, I, O, U) più qualche espressione extra (rabbia, tristezza, paura, ghigno). **Lingua e denti** modellati e visibili. Palpebre che **seguono il bulbo** (non si bucano), pelle con **sottosuperficie finta** e porosità, **rughe dinamiche** (normal map blendata sulle espressioni), occhi con cornea/riflesso e **caustica** finta, ciglia, sopracciglia, saliva (spec) nella bocca.
- Pipeline suggerita: Blender (testa + shape keys, script in `audio/sala3d/blender/` o nuova cartella `audio/faccia/blender/`) → GLB con morph targets → three.js. Se serve, **separa la testa** dal resto per il LOD e per montarla sul corpo del solista e sul primo piano a schermo.
- **Varianti**: almeno 3 «facce» (la mia/ neutra, la bocca-occhio di Radio KaOsS, un volto mostruoso) intercambiabili con lo stesso rig di blendshape.

### Tracking dalla webcam
- Usa un tracker **in-browser** (**MediaPipe Face Landmarker** con blendshapes e matrice di trasformazione della testa, via WASM/GPU; oppure equivalente valido). **Vendorizza** tutto in `audio/lib/` (wasm, js, file `.task`): la rete dell'ambiente di sviluppo e quella di chi usa il montatore dal desktop possono **non raggiungere CDN**; l'uso deve funzionare **offline** dopo il primo caricamento, e la prima volta si scarica da «DA SCARICARE» come per la sala 3D (nuova riga, barra di avanzamento, stato).
- `getUserMedia({video})` con scelta della camera dal pannello VOCE (come oggi si sceglie l'ingresso audio). **Tutto resta nel browser: nessun frame esce dalla macchina.** Dillo nell'interfaccia in una riga.
- **Mappatura**: i blendshape del tracker vanno sui morph del modello con **calibrazione** in 3 secondi («faccia neutra», «apri la bocca», «sorridi») e **smoothing adattivo** (One-Euro filter o simile: poco jitter da fermo, poca latenza quando ti muovi). Latenza totale webcam → schermo < 80 ms. Se il volto si perde: **sfuma** verso l'idle (respiro, sbattimenti) invece di congelarsi, e ricomincia da solo quando ti ritrova.
- Anteprima della webcam (piccola, specchiata) con i punti, un **indicatore di qualità** del tracking, e un tasto **«solo avatar / solo webcam / entrambi»**.
- **Lip-sync da audio** come ripiego e come rinforzo: dal microfono in VOCE, dal brano in MUSICA (usa l'analyser già presente; non scrivere un secondo ascolto: aggancia `ascolto.js`/`montatore.js`).

## 6 · Come si aggancia al montatore (punti di contatto, non romperli)
- `audio/sala3d.js` (+ `audio/sala3d/web/`): sala 3D e orchestra. **Interruttore**: «ORCHESTRA CLASSICA (attuale) / NUOVA» accanto al 2D/3D in alto. Riusa `Sala3D.attiva/scarica/stato/svuota` per il magazzino.
- `audio/montatore.js` (`M.live`, `M.modo`, `LIVE.anV` = analyser della voce, `LIVE.src`): da lì prendi microfono e segnali. Il microfono passa già per `VoceFx` (`audio/voce-fx.js`): per il lip-sync usa **la voce prima dell'effetto**, e fai che la faccia possa reagire all'effetto scelto.
- `audio/parole.js`: righe di testo con tempi (`tr.testo`). **Non** riscriverlo: leggi da lì.
- Pannelli: `audio/pannelli.js` e `audio/plancia.js` (schede con `<h4>` / `<details>`: aggiungi **«LA FACCIA»** in VOCE e in MUSICA, e **«ORCHESTRA»** con le opzioni nuove). Gli ID devono restare unici; la scheda **LE VISUAL** compare in MUSICA *e* in VOCE e si sposta col pannello attivo, non rompere questo.
- Il desktop (`desktop/index.html`, finestra `montatore.exe`) apre `audio/index.html` in un iframe con `allow="camera; microphone"`: la webcam deve funzionare **anche lì**, e a schermo intero fuori dal desktop. Gestisci permesso negato e nessuna camera senza errori rumorosi.
- Esportazione MP4 (`audio/esporta.js`): la faccia e l'orchestra nuova devono funzionare nel rendering offline; in esportazione la faccia in MUSICA usa il lip-sync da testo (non c'è webcam).
- Testi dell'interfaccia in italiano, tono del montatore (corto, minuscolo, senza maiuscole urlate tranne i titoli).

## 7 · Paletti tecnici
- three.js come ora (import dinamico già in `sala3d.js`). Niente build step obbligatorio: file statici serviti da `python3 -m http.server`. Se vuoi un build per generare asset, committa gli **output** e lo script.
- **Fallback sempre**: browser senza WebGL2/WASM/camera → resta la sala disegnata e il bulbo/bocca 2D, con un messaggio chiaro. Nessuna eccezione non gestita in console.
- Prestazioni: misura con `performance.now()`, mostra in un angolo (debug, nascondibile) ms CPU/GPU, triangoli, draw call. Pre-compila shader prima del primo frame. Nessuna allocazione per frame nel loop caldo.
- Determinismo per l'esportazione (vedi §2). Random sempre da **seed** (per musicista, per brano).
- Licenze: **tutto ciò che scarichi (modelli, texture, wasm, font) deve avere licenza che consente uso e ridistribuzione nel sito**; scrivi in `audio/lib/LICENZE.txt` nome, fonte, licenza. Niente asset di persone vere senza licenza, niente volti di persone reali ricostruiti senza consenso (la faccia «mia» è il volto dell'utente tracciato dal vivo, non un modello fatto da una foto di un altro).
- Il sito resta leggero per chi non scarica: **niente di tutto questo si carica** finché l'utente non preme «scarica».

## 8 · Come lavorare e come dimostrare che è fatto
Ordine suggerito (puoi cambiarlo, ma dichiaralo):
1. **Audit**: leggi `sala3d.js`, `blender/*.py`, le anteprime; scrivi 10 righe su cosa tieni e cosa butti.
2. **Un musicista di prova** (un violinista) fatto benissimo, rig + IK + animazione archetto/dita, in una pagina di prova `audio/prova-musicista.html`. Se è bello, si scala; se no si rifà **prima** di moltiplicarlo.
3. **Tutte le sezioni**, poi il direttore, poi le percussioni, poi la varietà e il teatro.
4. **Volto + blendshape** in una pagina di prova `audio/prova-faccia.html` con sliders per ogni morph e il tracker webcam; poi lip-sync da audio; poi lip-sync da testo.
5. **Integrazione** nel montatore, pannelli, magazzino, desktop, esportazione.
6. **Rifinitura**: luci, polvere, secondary motion, LOD, prestazioni.

**Verifica obbligatoria (Playwright/Chromium sono già installati nell'ambiente: `require('playwright')`, `chromium.launch()`; per la webcam usa `--use-fake-device-for-media-stream --use-fake-ui-for-media-stream`, e/o un video registrato come camera finta `--use-file-for-fake-video-capture=file.y4m`):**
- Screenshot di ogni inquadratura (`INQ`) con una canzone di `RadioKaoSs/canzoni/` in riproduzione, **prima e dopo**, a `deviceScaleFactor: 2`; guardali davvero e correggi ciò che è brutto (mani che bucano lo strumento, gambe storte, occhi che si intersecano col colletto).
- Un **filmato breve** (sequenza di frame a 30 fps → webm/gif) di: un violino che suona 4 battute, il direttore, i fiati, le percussioni su un colpo, e la faccia che dice una frase (da audio e da testo).
- Numeri: fps medio e p95 in campo medio e in primo piano, triangoli, draw call, MB scaricati.
- Test del tracking con un **video di una faccia** (se ne hai uno lecito) o con il fake device: mostra che i morph si muovono e che al buio/senza volto la faccia va in idle senza errori.
- Nessun errore in console tranne le connessioni di rete bloccate dall'ambiente.
- Elenco onesto di **cosa non hai potuto verificare** (per esempio una webcam vera, una GPU reale, le prestazioni su un portatile debole).

## 9 · Cosa NON fare
- Non consegnare «un'orchestra migliorata» che ha solo più poligoni: **se il movimento non convince, non è fatto**.
- Non fare animazioni a sinusoide travestite: ogni gesto deve essere agganciato a un evento musicale (battere, nota, sezione, dinamica) o a una scelta di recitazione.
- Non copiare modelli di persone reali, né usare librerie che mandano video/audio a server esterni.
- Non rompere l'esistente: la sala disegnata, la sala 3D attuale, la regia, gli effetti voce e le visual devono continuare a funzionare come ora.
- Non fermarti a metà con «il resto lo faccio dopo»: se il budget non basta, consegna **meno cose, fatte bene** (per esempio: archi + direttore + faccia perfetti, il resto con la versione attuale) e dichiaralo.
