# Il sito 3D — piano a blocchi

Il sito 3D è la terza forma del sito, accanto al **sito classico** (`sito.html`),
al **sito 2D** (`museo.html`) e al **sito desktop** (`desktop/index.html`).
Si entra da liminal.exe → «Sito 3D». Oggi esiste un solo pezzo: **Radio KaOsS 3D**
(`radio-kaoss.html` + `kaoss3d/`), con la sala e la **stanza del live** (porta LIVE tra gli spot e le canzoni).

L'idea: rifare in 3D lo stesso giro del gioco 2D — un **hub** (il corridoio)
con le porte delle stanze — ma con le regole del 3D che già funzionano in
Radio KaOsS.

---


## IL MONDO FUORI È STATO RIFATTO DA ZERO: «NOTTE 04» (`kaoss3d/notte04/`)

Quello che più sotto si legge su `fuori.js`, `fuori3d.js`, `giganti.js`, `mondo.js`, `rovine.js`, `abbellimenti.js` riguarda il mondo
di prima: è in `cestino/mondo-esterno-vecchio/`, scollegato.

- **Cos'è**: una città di notte sotto la pioggia, in prima persona. Cinque quartieri comandati dall'occhio: si va al ripetitore, lo si forza,
  si resiste a tre ondate; il quartiere cambia luce, torna la gente, e lì restano torretta, negozio e viaggio rapido. Presi tutti e
  cinque si apre la valle (Edward, il capo). Dopo: la notte infinita in piazza, col record. Moneta: teste di margherita. 14 casse nascoste.
- **Niente modelli scaricati**: tutto è costruito dal codice. Le luci non sono luci vere: sono in una mappa vista dall'alto (`luce.js`).
- **File**: `notte.js` (la stanza, riflesso, passanti) · `citta.js` (palazzi, collisioni, strada dei nemici) · `luce.js` (shader, cielo, pioggia) ·
  `insegne.js` · `gente.js` (folla ed effetti) · `giocatore.js` (corsa, doppio salto, scatto, gancio) · `nemici.js` · `partita.js`
  (assalti, negozio, mappa, schermo, salvataggio `kaoss/notte04b`) · `musica.js`.
- **Agganci nel sito**: `viaggio.js` usa `st.motore` se c'è (solo fuori); `st.fuori` dice a `main.js` che sei ancora in città anche sui
  tetti più alti del bunker. Per le prove: `window.__kaoss.ctx.__notte04`.
- **Cambiando un file di `notte04/`** alzare il suo `?v=` in chi lo importa, poi quello di `notte.js` in `main.js`, poi `main.js` in `radio-kaoss.html`.
- **Post-atomica, dicembre 2026**: notte di luna, palazzi crollati coperti di verde, case dove si entra, luna park, scalo, bosco, cratere,
  sfasciacarrozze. La luna fa ombre precalcolate (`luce.js`, `ombre()` in `citta.js`). La città si costruisce a rate: `citta.lavori`, `citta.pronta`,
  prima gli isolati vicini a chi gioca.
- **L'inizio** (`festa.js`): civili e nessuna margherita, niente armi → in piazza si attacca l'antenna → l'occhio diventa palla da discoteca, parte
  `tg0.mpeg` dall'inizio, tutti ballano e poi fioriscono → due secondi e mezzo di sguardo → le ondate. Fasi: `quiete, sale, ballo, guarda, gioco`.
  Per rivederlo da capo: cancellare `kaoss/notte04b` dal localStorage.
- **Misure** (stessa macchina senza scheda video, stesso viewport): desktop 262-909 → 63-124 disegni per fotogramma; telefono 195-319 → 67-81.
  I fotogrammi al secondo su un telefono vero non sono ancora stati misurati.

- **Il ballo non si accorcia** (23 dicembre 2026): alla festa la folla della piazza balla tutta e a pieno dal primo secondo della canzone, trenta
  secondi ancora da persone (`PETALI`), poi fiorisce uno alla volta continuando a ballare fino a 64 (`BALLO`). La folla della piazza non dipende dalla
  quota: c'è sempre tutta. Le ondate del primo ripetitore hanno i loro tempi (`PRIMA` in `partita.js`), perché il ballo si mangia un pezzo di canzone.

## L'hangar è più raccolto (23 dicembre 2026)

Da 20 × 38 m, alto 12,8, a **17 × 33 m, alto 11**, con le luci dall'alto un po' più calde: deve sembrare casa. Porte, statua e schermi hanno la stessa
grandezza di prima. Le misure stanno in `blender/hangar.py` (`X0…HC`, `COLONNE`) e in `hangar.js` (`X0…ZS`, `CAMPATE`): vanno cambiate insieme, poi si
rifà il modello, si comprime (`comprimi.sh hangar`), si rimisurano i muri dei ragni (`hangar-muri.js`) e si spostano i `CUMULI`.

## Le braccia del personaggio (`guanto.js`)

Un modello solo per tutte le armi (fuori, bunker, Lucidus, fanciullo): le dita girano davvero attorno all'impugnatura, che va descritta con mezza
larghezza e mezza profondità; l'indice va al punto del grilletto; braccio con spalla e gomito. Le prese di ogni arma sono in `guerra.js`, dopo `const prese`.
`guerra.js` prende il numero di versione dall'importmap in `radio-kaoss.html`: si alza lì.

## La scritta bianca in basso non c'è più

`ctx.say` esiste ancora ma tace: basta il tutorial. In `main.js` resta `avviso()`, solo per i guasti veri.

## Le regole del 3D (valgono per ogni stanza)

| | computer | telefono |
|---|---|---|
| guardarsi intorno | il mouse (clic = cattura il mouse, Esc lo libera) | si muove il telefono (giroscopio); senza sensore si trascina col dito |
| spostarsi | clic su pavimento o cosa = teletrasporto; W A S D / frecce per camminare | tocco su pavimento o cosa = teletrasporto |
| usare le cose | clic su quello che c'è nel mirino | tocco |
| contenuti (video, giochi, siti) | si aprono a tutta vista sopra la stanza, «esci ✕» o Esc per tornare | uguale |

- **Una stanza alla volta.** Si disegna e si anima solo la stanza dove si è
  (come oggi sala ↔ stanza del live). Le altre non si caricano finché non si
  apre la loro porta: stessa logica di leggerezza di liminal.exe.
- **Qualità automatica.** Sul telefono meno pixel e meno ombre (`quality.high`),
  e se gli fps scendono sotto 32 la qualità si abbassa da sola (già c'è).
- **Ogni stanza è un modulo** `kaoss3d/<stanza>.js` che esporta
  `build(scene, ctx) → { group, interact, colliders, nodes, entry, bounds, update }`.
  È la forma di `cantina.js`: si copia quella.
- **Indirizzi diretti.** `?stanza=<id>` entra subito in una stanza (oggi: `?stanza=live`).

---

## I blocchi

### Blocco 0 — il motore (da fare per primo)
Trasformare `kaoss3d/main.js` da «la sala di Radio KaOsS» a **motore liminal 3D**:
- un elenco di stanze `{ id, modulo, dove (Y o X separati), porte }`;
- caricamento della stanza **al momento** (`import()` dinamico) quando si apre la porta;
- passaggio fra stanze col battito di ciglia (il velo di `viaggio.js`);
- la pagina diventa `sito-3d.html` (radio-kaoss.html resta come indirizzo che entra nella sala).

### Blocco 1 — l'hub: il corridoio (FATTO, versione semplice)
`kaoss3d/corridoio.js` · `radio-kaoss.html?stanza=corridoio` (ci porta «Sito 3D» di liminal.exe).
Corridoio giallognolo coi neon, cinque porte: I Chi sono, II Radio KaOsS (aperta:
porta nella sala), III Visual & AI, IV Memorie del Cosmo, V Codice · Interattivo.
Le porte senza stanza hanno il nastro rosso e rispondono «in lavorazione».
Dietro, la porta per tornare a liminal.exe. La porta della sala riporta qui.

### Blocco 2 — I · Radio KaOsS (FATTO, da rifinire)
- la sala: bancone col coniglio, puntate, spot, canzoni, concetto, computer di Zona Larga
- **la stanza del live** (dalla porta LIVE tra gli spot e le canzoni): lumache, conigli, casse, lampadina,
  schermo di Radio KaOsS live → `RadioKaoSs/index.html` e il gioco (`museo.html?stanza=kaoss`)
- da fare: un audio della stanza (ronzio della lampadina, bassi dalle casse)
- **rifatta in Blender (ramo sito3d-blender)**: `kaoss3d/live3d/blender/stanza.py` costruisce la stanza col ferro
  dell'hangar (pilastri a H chiodati, travi, croci di Sant'Andrea, lamiera ondulata, strisce di luce fredda, neon ON AIR),
  cuoce luce e ombre in `guscio.webp` + `cose.webp` ed esporta `live.glb`; `kaoss3d/live3d.js` la mostra gia' illuminata
  e ci rimette sopra proiezione, monitor, casse, conigli, lumache, porta. Se non si carica, torna `cantina.js`.
  Rifare: `blender --background --factory-startup --python kaoss3d/live3d/blender/stanza.py -- --esporta kaoss3d/live3d`
  (circa 8 minuti; `--anteprima foto.png --camera ref,ingresso,sinistra` per le foto di prova).
- **la sala, il guscio rifatto in Blender**: `kaoss3d/live3d/blender/sala.py` rifa' muri, pavimento e soffitto di
  `stanza/room.js` con le stesse immagini (`kaoss3d/tex/desktop/sala-*.webp`) e ci mette il ferro (pilastri a H, travi
  d'acciaio, corrente, lamiera in basso, finestre e porta di ferro, tubo della lampadina). Qui le luci vere restano
  (lampadina che oscilla, sole rosso con le ombre): Blender cuoce solo il colore (`sala-colore.webp`) e la luce che
  rimbalza (`sala-luce.webp`, lightMap). `kaoss3d/sala3d.js` la carica e chiama `buildRoom(scene, { guscio: false })`
  per vetri, tenda, porta e botola; se non arriva, torna la sala di prima. Rifare (mezzo minuto):
  `blender --background --factory-startup --python kaoss3d/live3d/blender/sala.py -- --esporta kaoss3d/sala3d`.
  Attenzione: `room.js` salta le sue texture con `salta()` per non spostare i numeri delle immagini cotte.
- **la cucina (Chi sono), rifatta in Blender come la sala**: `kaoss3d/live3d/blender/cucina.py` fa muri, piastrelle,
  soffitto, mobili giganti, pensili, frigo, tavolo e sedie con le immagini `cucina-*.webp`, piu' il ferro a misura di
  casa gigante (pilastri a H, tre travi, corrente, lamiera al posto del battiscopa, tubi fino alle tre luci).
  `kaoss3d/cucina3d.js` carica `kaoss3d/cucina3d/` e chiama `buildCucina(scene, ctx, { guscio3d })`: cucina.js salta
  quei pezzi (con `salta()`) e tiene ante, tana del topo, inchiostro, ossa, scritte, ragni, porticina e luci. Le
  scritte non vedono il guscio come ostacolo: le zone dei mobili e del ferro sono `vietate` a mano in cucina.js.
  Rifare (meno di un minuto): `blender --background --factory-startup --python kaoss3d/live3d/blender/cucina.py -- --esporta kaoss3d/cucina3d --campioni 384`.
  Le scritte sono cambiate di posto: da lì in poi (`cucina` n. 61) si disegnano dal vivo finche' non si ricuoce la cache delle texture.
- **la cameretta (Memorie del Cosmo), rifatta in Blender come la sala**: `kaoss3d/live3d/blender/cameretta.py` fa muri
  (quello di fondo coi buchi delle finestre), pavimento, soffitto, letto, scrivania, case, comodino, mensole, la cassa
  dei televisori, i telai di ferro con le immagini `cameretta-*.webp`, piu' il ferro in piccolo (pilastrini a H negli
  angoli, due travi sul soffitto, listello in alto, lamiera bassa, il tubo della corrente fino alla scrivania).
  `kaoss3d/cameretta3d.js` carica `kaoss3d/cameretta3d/` e chiama `buildCameretta(scene, ctx, { guscio3d })`. I due neon
  del soffitto sono scesi a `H - 0.25` (passano sotto le travi) e il letto si e' staccato di 14 cm dal pilastro.
  Rifare: `blender --background --factory-startup --python kaoss3d/live3d/blender/cameretta.py -- --esporta kaoss3d/cameretta3d --lato 2048 --campioni 1024`
  (la stanza e' buia: lo script spegne il campionamento adattivo, se no la luce cotta e' granulosa).
- **il cinema (Visual & AI), rifatto in Blender come la sala**: `kaoss3d/live3d/blender/cinema.py` fa i muri con gli
  stessi buchi (la forma esce dallo stesso `rng(501)` di cinema.js, rifatto in Python), la moquette, il soffitto, il palco
  e la cornice dello schermo con le immagini `cinema-*.webp`, piu' il ferro: quattro capriate reticolari, i pilastri a H
  dove il muro e' intero, le mensole chiodate sopra i buchi, la lamiera bassa. `kaoss3d/cinema3d.js` carica
  `kaoss3d/cinema3d/` e chiama `buildCinema(scene, ctx, { guscio3d })`; pilastri e mensole sono `vietate` per le scritte.
  Rifare: `blender --background --factory-startup --python kaoss3d/live3d/blender/cinema.py -- --esporta kaoss3d/cinema3d --campioni 1024`.
  Le scritte sono cambiate di posto: da lì in poi (`cinema` n. 62) si disegnano dal vivo finche' non si ricuoce la cache.
- **la mostra devastata (Illustrazioni), rifatta in Blender come la sala**: `kaoss3d/live3d/blender/mostra.py` fa le tre sale
  (muri coi vani, la finestra rotta, battiscopa, cornicioni, stipiti, il marmo, i controsoffitti col buco, i binari) con le
  immagini `mostra-*.webp` proiettate dal mondo come prima; la finestra e il buco escono dallo stesso `rng(8800)` di mostra.js.
  Il ferro: quattro portali d'acciaio chiodati (z -7.4, -16.6, -19.2, -28.6, tra i quadri). Dei muri di perimetro si cuoce
  solo il lato dentro. `kaoss3d/mostra3d.js` chiama `buildMostra(scene, ctx, { guscio3d })`; in mostra.js le forme dei buchi
  si fanno lo stesso (consumano r() come prima), cosi' macerie, pannelli e conigli restano dove stavano.
  Rifare: `blender --background --factory-startup --python kaoss3d/live3d/blender/mostra.py -- --esporta kaoss3d/mostra3d --lato 3072 --campioni 1024`.
- **la metropolitana, rifatta in Blender in un altro modo**: la stazione e' lunga 60 m e un colore cotto sarebbe sfocato.
  `kaoss3d/live3d/blender/metro.py` fa le forme (muri, volta, testate con la bocca della galleria, banchina, scale) con le
  stesse UV di metro.js (prima UV) e una seconda UV per la luce che rimbalza (`metro-luce.webp`); le piastrelle, il cemento,
  la graniglia e lo sporco restano quelli disegnati da metro.js. Il ferro (colonne verdi chiodate, trave lunga, costoloni
  sotto la volta, lesene sul muro di fronte, mensole) ha il colore cotto in `metro-ferro.webp` sulla seconda UV.
  Le forme lunghe sono tagliate a pezzi di 6 m, se no l'atlante resta vuoto. Il glTF gira la prima UV: metro3d.js la rigira.
  Le texture di metro.js salvate dal sito (per l'anteprima e per il colore della luce) sono in `live3d/blender/tex-metro/`.
  Rifare: `blender --background --factory-startup --python kaoss3d/live3d/blender/metro.py -- --esporta kaoss3d/metro3d --lato 2048 --campioni 1024`.
- **il mondo fuori, a pezzi (scelta: "prima strada")**: la citta' resta quella di fuori.js (i palazzi si rompono, il sole si
  muove: niente luce cotta). Da Blender (`kaoss3d/live3d/blender/fuori.py`) arrivano pezzi di ferro dell'hangar col colore e
  le ombre di contatto cotti (`fuori3d/fuori-colore.webp`), aggiunti da `kaoss3d/fuori3d.js` dopo il mondo di prima.
  Pezzo 1 (fatto): la tettoia d'acciaio sulla botola del bunker e il traliccio dello schermo gigante (due torri, trave
  reticolare coi fari, passerella grigliata). Non toccano dove si cammina: niente collisioni nuove.
  Le ombre del sole ora vanno a passi di un pixel della loro mappa (non tremano camminando) e sono piu' strette (+-28 m).
  Pezzo 2 (fatto): tre passerelle reticolari sopra la via dei manifesti (z 27.2, 33.6, 41; alte 7-11 m), una un po' storta.
  Pezzo 3 (fatto): la chiesa sventrata. Colonne d'acciaio sul moncone del muro est crollato con la trave che rifa' il bordo,
  tre centine reticolari fra gli archi di pietra, arcarecci, catene coi capochiave. Tutto in alto o nel muro: niente collisioni.
  Rifare: `blender --background --factory-startup --python kaoss3d/live3d/blender/fuori.py -- --esporta kaoss3d/fuori3d --lato 2048 --campioni 8`
  (poi togliere `fuori3d/fuori-luce.webp`: non serve).

### Blocco 3 — IV · Memorie del Cosmo (FATTO: la cameretta cyberpunk, `kaoss3d/cameretta.js`)
La cameretta di un bambino in un mondo cyberpunk: schermi col codice, neon rossi, un faro che passa,
dalle finestre la città con l'occhio al posto del sole e gli uomini margherita; sulla scrivania il CRT
col programma di montaggio (il corto, la presentazione, gli estratti); i manifesti DIO DEVE MORIRE.

### (vecchia idea) Memorie del Cosmo
Il razzo dentro la stanza, il computer di bordo con le pagine del libro, la
proiezione del film. Il portello del razzo porta al Ministero della Carne
(Operation Godkiller, Protocollo Deicida).

### Blocco 4 — III · Visual & AI (FATTO: il cinema, `kaoss3d/cinema.js`)
Una galleria di schermi sospesi nel buio: ogni schermo un reel. Guardato da
vicino parte muto in bianco e nero (come i televisori della sala), toccato si
apre grande.

### Blocco 5 — V · Codice (FATTO: l'ascensore e il primo gioco)
`kaoss3d/ascensore.js`: la cabina con 6 bottoni, ognuno un gioco 3D. Il bottone 1 porta a
`kaoss3d/gioco1.js` — IL FANCIULLO. Esci dall'ascensore (le porte si aprono alle tue spalle) in una
stanza diroccata: muri sfondati, soffitto bucato, macerie; ai muri i manifesti «anche i conigli hanno le
ali»; per terra scheletri di coniglio e centinaia di denti (instanced). In mezzo il fanciullo, sagoma nera
col coniglio, legato a fili che strisciano fino a lampadine: poche accese, a scatti. Dietro di lui il muro
è crollato: il mare nero, il cielo cieco e all'orizzonte un ragno immenso che passeggia. Dice frasi storte,
poi «vuoi giocare?». Se dici sì, la casa infinita: bagno, cucina, salotto, camera, gigantesche, una dopo
l'altra; la tana in fondo porta alla stanza dopo; i ragni ti inseguono se ti vedono. Se ti prendono: nero
e glitch, nessuna scritta, e sei di nuovo davanti a lui: «le bugie hanno le gambe corte?». Record in
localStorage. Per le prove: `window.__stanze` (avanza(sec), muori()).
Il fanciullo è una sagoma nera seduta a gambe incrociate, con gli occhi rossi e il coniglio in grembo.
Nella casa hai in mano una pistola ad acqua (spaventa i ragni, il serbatoio si svuota e si ricarica) e una
spada: i ragni salgono anche sui muri e sparano tele; quando il cerchio al centro diventa verde le tagli,
altrimenti resti intrappolato 3 secondi. Computer: tasto sinistro tenuto = acqua, destro o spazio = spada.
Telefono: i tasti «acqua» e «spada» a destra.
Non ci si teletrasporta più, né col telefono né col computer: si cammina (W A S D, frecce, levetta) e le
cose si usano da vicino.
Il sound design è in `kaoss3d/suoni.js`: un ambiente sintetizzato per ogni stanza, i passi che cambiano col
pavimento, le porte, il campanello dell'ascensore; nel gioco il carillon vicino al bambino, il cuore che
batte quando i ragni cacciano, le zampette. Tutto passa da «suono: sì/no».
I bottoni 2–6: in lavorazione. Indirizzi diretti: `?stanza=ascensore`, `?stanza=gioco1`.

### (vecchia idea) Interattivo
Una sala giochi: cabinati per Lucidus, Sandpay, Simbolo, Eyes in the Sky, «?»,
la Galleria. Il ragno, e dietro il subconscio.

### Blocco 6 — V · Illustrazioni
Le illustrazioni appese come quadri, con una luce ciascuna; avvicinandosi si
staccano dal muro.

### Blocco 7 — VI · Materiali
Cortometraggi, canzoni, pubblicità: un archivio di scaffali e nastri.

### Blocco 8 — VIII · Zona Larga
La stanza buia col cabinato-computer: dentro si apre liminal.exe desktop
(come già nel cabinato della sala di Radio KaOsS).

### Blocco 3b — I · Chi sono (FATTO: la cucina gigante, `kaoss3d/cucina.js`)
La cucina di una casa gialla in scala ×6: il visitatore è piccolissimo. Frasi del libro ovunque,
inchiostro che cola, ossa e brandelli, luce rotta. Si esce da una porticina nel battiscopa.

### Blocco 10 — la metropolitana (FATTO: la stazione LIMINAL, `kaoss3d/metro.js`)
La mappa del corridoio porta in stazione. Biglietto, fermata sulla mappa grande, il treno arriva; si sale e si
viaggia (galleria, poi il paesaggio delle terre con l'occhio al posto del sole) fino alla stanza scelta.
`?stanza=metro`. Per le prove: `window.__metro` (lo stato).

### Blocco 9 — il resto del mondo
Bio, contatti, la soffitta, il sotterraneo con la metro, il subconscio, il
Ministero. Ultimi, quando le stanze principali ci sono.

---

## Ordine consigliato
1. Blocco 0 (motore + caricamento a stanze) — senza questo ogni stanza in più appesantisce.
2. Blocco 1 (hub) con le porte che portano a Radio KaOsS e alle stanze «in lavorazione».
3. Una stanza per volta: Zona Larga (è piccola) → Cosmo → Visual → le altre.
4. Quando l'hub c'è, il «Sito 3D» di liminal.exe smette di dare l'errore
   «in lavorazione» e porta nell'hub.

## Pezzi condivisi
- `ragno.js` (ragni articolati), `coniglio.js` (conigli veri: pelo, muso, balzi, vagano evitando le cose),
  `margherita.js` (uomini con la testa a margherita), `lumache.js` (con le zone da evitare).

## Le texture cotte (caricamento veloce)
Le texture si disegnano col codice, ma disegnarle a ogni visita costa secondi (sul telefono molto di più).
Allora si **cuociono** una volta in immagini WebP: `kaoss3d/tex/desktop/` e `kaoss3d/tex/telefono/`, con un
`manifest.json` per cartella. A ogni visita il sito scarica le immagini invece di disegnare (`stanza/tex.js`).
- Le texture che si animano (schermi, codice, montaggio) restano disegnate dal vivo: la cottura le riconosce da sola.
- Se una stanza cambia e le misure non tornano più, quella stanza torna a disegnare dal vivo: niente immagini sbagliate.
- `?senzacache` nell'indirizzo disegna tutto dal vivo (per confrontare).

**Dopo aver cambiato una stanza, ricuocila** (se cambia la base — sala, stanza del live, corridoio — ricuoci tutto, base per prima):
```
node tools/cuoci-server.js
http://localhost:8091/radio-kaoss.html?cuoci=desktop&parte=base     (poi parte=visual, chi, cosmo, codice = la hall dell'hotel, lift = l'ascensore)
http://localhost:8091/radio-kaoss.html?cuoci=telefono&parte=base    (poi parte=visual, chi, cosmo, codice = la hall dell'hotel, lift = l'ascensore)
```
Aspetta «cottura finita». Le cartelle `kaoss3d/tex/` vanno pubblicate col sito.

---

## Revisione di dicembre 2026
- **Il mix** (`kaoss3d/mix.js`): tutti i suoni del 3D passano da una catena sola (taglio dei bassi sporchi,
  acuti smussati, un po' di riverbero, compressore, limitatore). Anche i suoni che prima andavano dritti alle
  casse (spari, vento, droni, fogne) ora passano dal volume del sito: «suono: no» spegne tutto.
  Ogni stanza ha la sua quantità di riverbero (`mix.aria`, in `main.js`).
- **I filtri della mostra** (VI · Illustrazioni): quattro prove VHS / glitch / neon — `1 VHS neon`,
  `2 glitch magenta`, `3 CRT ciano`, `4 sogno rosa`, `0 originale`. Tasto F o i bottoni in basso; la scelta
  si ricorda (`localStorage kaoss.filtro`). Coi filtri accesi i quadri hanno il tubo al neon intorno.
- **Fuori, il mondo aperto**:
  - la mira: tasto destro (o C; MIRA sul telefono) stringe la vista, rallenta il mouse e chiude la rosa dei
    colpi; correndo si allarga. Un piccolo aiuto alla mira per la pistola (2 gradi).
  - chi arriva fuori a mani vuote trova la pistola; la vista è più larga (FOV 76) e lo schermo della piazza è
    più grande.
  - le margherite: niente più passeggini; trovano la strada con un campo di flusso sulla griglia del mondo
    (città e fogne), si aggirano gli ostacoli, se si incastrano cambiano lato, ti circondano invece di
    mettersi in fila, non si compenetrano. Salgono dai **tombini** (il coperchio si alza e scivola).
  - **il quartiere del mercato** a nord della via delle ossa: strade A e B, la traversa, la piazzetta con le
    bancarelle. Le costole del gigante piantate in strada sono ostacoli veri.
  - **le fogne**: ogni tombino è una porta (clic per scendere, la scala per risalire). Cunicoli sotto le strade,
    la camera di raccolta (cassa di munizioni, biglietto) e il nido. Stanno a `x + 400` (`FX` in `fuori.js`).
  - i video di Memorie del Cosmo sugli schermi: la presentazione e gli estratti prima, il corto per ultimo.
- **La hall dell'hotel**: il montacarichi «SITO 2D» sul muro del bar e il computer con liminal.exe sotto il
  ritratto di Edward portano a `museo.html`.
- Le stanze cambiate (fuori, mostra, hotel) vanno **ricotte** (`parte=fuori`, `illustrazioni`, `codice`):
  finché non lo sono, quelle stanze disegnano le texture dal vivo.

### Seconda revisione (dicembre 2026)
- **Filtro VHS rosso** fisso su tutto il sito 3D (main.js, `VHS`): leggero, senza selettore. Sta dopo il pass `film` e ne rispetta l'alfa (i buchi magenta degli schermi restano buchi). Il rumore usa `fract(t)`/`mod`: col tempo che cresce il vecchio hash faceva strisce nel nero.
- **Corridoio**: insegne tutte rosse "EXIT" (sotto, piccolo, la stanza), porte chiuse, corridoio largo 3.9 m (era 3.2). Il canvas delle insegne ha misura nuova, così non torna fuori la vecchia cottura.
- **Open world**:
  - collisioni: chi gioca è un cerchio di 0.42 m (`liberoP`), le margherite vive sono solide, macerie, contrafforti, teschio e altare hanno collider;
  - il **quartiere dei neon** (`CITTA`): griglia di strade a nord-est, palazzi generati lungo le strade (`filaCitta`, mai sopra una strada), insegne al neon da un atlante, fili di lampadine, piazza con la fontana secca, auto nuove;
  - estetica: asfalto e selciato bagnati con riflessi (PMREM di un piccolo mondo finto), finestre accese (emissive), pioggia con suono, filtro "distopia" più morbido;
  - funzioni: minimappa (in alto a destra, ruota con lo sguardo), mappa grande col tasto **M**, **spazio** salta, **F** usa la cosa davanti.
- Le texture nuove sono canvas propri (`tela()`), fuori dalla cottura: quelle già cotte restano valide.

### Terza revisione (dicembre 2026)
- **La discoteca (tg0)**: ogni 30 minuti (la prima dopo 2 minuti e mezzo). Si fa notte piano (`notte` nel cielo: nuvole nere, stelle; sole, luce e nebbia si spengono), tutti i video vanno in pausa con «BALLATE MARGHERITE» sopra e alla fine riprendono da dove erano.
- **I video sparsi**: cartelloni sui tetti dei palazzi alti, schermi sulle facciate intorno alla piazza, pile di televisori davanti ai negozi, l'altare. Lo schermo grande ha sempre il suo video; gli altri 4 (2 sul telefono) vanno agli schermi che si vedono meglio e non sono coperti da un palazzo. Gli altri mostrano il segnale di riserva (l'occhio, la neve). I video stanno in uno strato sotto la scena ordinati per distanza: uno schermo lontano non si infila più dentro quello grande. Il video è ritagliato (non stirato) e un po' più grande, così i bordi di YouTube restano fuori.
- **Edward Industries**: tetti a shed veri, cornicioni, corpi addossati, torri scale, tubi in facciata, serbatoi, sfiati, nastri trasportatori; la valle con tetti a falde e finestre accese; veli di foschia fra i piani. Fuori il piano vicino della camera è a 0.09 (era 0.03): la profondità basta anche a 400 m e i palazzi lontani non sfarfallano più.
- **Il pavimento**: niente più plastica lucida; asfalto e selciato opachi con chiazze bagnate (`bagnato()`, una roughness map grande), pozze con il bordo sfumato.
- **Le fogne**: la volta è bucata sotto ogni tombino; guardando in su si vede il pozzo, la scala che sale e la luce che passa dai fori del coperchio.
- **I palazzi dove si entra** (`PALAZZI`, interni a `x - 700`, `PX`): quattro portoni aperti nel quartiere dei neon. Dentro: stanze con carta da parati marcia, lampadine nude, finestre murate, mobili, scritte tetre colate sui muri, scale vere fra un piano e l'altro. Il palazzo più alto (insegna «memorie del cosmo» sul portone) ha 6 piani: in cima la stanza delle candele e la porta che porta alla **cameretta** (`ctx.entra('cosmo')`). La porta EXIT al piano terra riporta in strada.
- **I banditi**: nelle case, accucciati dietro i mobili; quando ti vedono (o senti sparare) si alzano e sparano. Colpo in testa = morto; morti lasciano 4 colpi di pistola.
- La grana del filtro ora sparisce nel nero (main.js): nelle stanze buie non ci sono più puntini.

### La notte del 4 dicembre 2026 (lavoro da solo, dal PROMPT-STASERA)
**Lucidus — fase 1: si rompe tutto** (fatto, provato nel pannello)
- I mobili (`nuovoK(ce).mob(mat, hp, fn)`) hanno vita e materiale (`MAT_MOB`: legno, metallo, plastica, vetro, carne, carta). A metà vita fanno schegge; rotti tolgono i collider, rifanno i secchi uniti della stanza, volano i pezzi e cade la merce degli scaffali (a volte una lampada). Ricordati per cella in `mobRotti`.
- Le porte (`L.porta`): si chiudono a metà dei lati 'porta', si sfondano a colpi o di spalla camminandoci contro; i nemici le sfondano. Le plafoniere si rompono (`rompiNeon`).
- Le cose sciolte (`SCIOLTI`: cassa, armadietto, carrello) si spingono camminandoci contro (barricate), si rompono e lasciano roba.
- Il bruto sfonda mobili e barricate sulla sua strada; i nemici bloccati attaccano quello che hanno davanti (stato 'rompe'). Le esplosioni rompono mobili, porte, neon.
- L'uomo lanterna e il suo bancone non si rompono (scelta: è il negozio). L'atrio torna com'era a partita nuova (`ripristinaHub`).

**Lucidus — fase 2: difese e basi** (fatto, provato)
- La buca è tolta dal negozio (la voragine dal pavimento resta).
- Fantasma a griglia di 25 cm, rosso/verde (`ciSta`), montaggio con rimbalzo, barra della vita sulla difesa che guardi, tieni premuto V/METTI per riparare (1 lampada per terzo di vita; ripara anche il generatore rotto). Torretta con inerzia, rinculo, bossoli, laser.
- Il generatore fa una **base**: luce calda, ronzio, cavo luminoso fino all'atrio, bordo, segno sulla mappa. Nelle basi accese le torrette hanno corrente e i nemici bruciano. I nemici attaccano i generatori (campo `distG`); le ondate dichiarano la base che vogliono («stanno andando al…»), le basi lontane subiscono un assedio astratto.
- **Robot sorvegliante** (30 lampade, sblocco 3): due per base, pattuglia, spara, raccoglie le lampade nel cesto e le porta a te; si spegne se la base va al buio.
- Pagina «le basi» nel menu Esc.

**Lucidus — fase 3 (lista gameplay)** (fatto, provato)
- **Potenziamenti**: alla fine di ogni ondata, 1.8 s dopo, tre carte a caso (tasti 1-2-3 o clic/tocco); si sommano. Mano pesante, occhio fino, pelle di cartone, cuore nuovo, calamita, raccolto, pila lunga, muratore, officina, scintilla, sete. Azzerati a partita nuova. Il gioco è fermo mentre scegli (stesso meccanismo del negozio).
- **Élite** dall'ondata 3 (fino al 30%): corazzato, rapido, esplosivo, gemello, vampiro. Anello colorato che gira sopra la lampadina + alone sul corpo, luce del colore del modificatore; la prima volta che ne vedi uno per tipo, l'annuncio. +3 lampade.
- **Batteria della torcia**: si scarica accesa (0.45/s, 0.6 con la torcia grande), si ricarica spenta e nelle basi, +4 per lampada raccolta. Sotto 15 la torcia trema; a 0 si spegne. Barra «TORCIA» in alto a destra (si tocca sul telefono per accendere/spegnere).
- **Labirinto del giorno**: pagina nel menu Esc; seme dalla data (uguale per tutti fino a mezzanotte), record a parte (`kaoss/lucidus-record-giorno-AAAA-MM-GG`).

**Mondo fuori — la Edward Industries rifatta (richiesta: «la mappa così fa schifo, deve essere accurata»)** (fatto, provato)
- Nuovo file `edward.js`: la pianta sta in costanti (`SALA`, `ALA`, `PORTONE`, `MURI`, `AREE`, `STANZE`, `PB`) e da lì nascono muri, collider e mappa: quello che vedi è quello che c'è sulla mappa.
- **La sala dei giganti** (46×44 m, alta 18, oltre il piazzale, portone di 10 m): quattro presse che battono (il maglio sale piano e cade, tonfo e scintille), il nastro che porta casse e teste di gigante (InstancedMesh), due fornaci col bagliore sul pavimento, la culla d'impalcatura con le catene, il carroponte che va avanti e indietro con un braccio di gigante appeso, passerelle in alto (solo da vedere), plafoniere, «REPARTO GIGANTI» dipinto per terra, lucernari del tetto a shed.
- **Il gigante (missioni.js) dorme lì**, davanti alle fornaci, e guarda il portone: è il padrone di casa (`PB` viene da edward.js). Testi del lavoro aggiornati.
- **L'ala nord**: gli uffici (scrivanie con schermi che glitchano, lattine, cavi), l'ufficio di Edward (scrivania, ritratto, **cassaforte**: 15 teste e un biglietto, una volta), il covo dei robot (armadi server coi led, trono di monitor, luce verde), il magazzino (due scaffalature, merce, muletto) con la porta sulla via nord. Le scritte impossibili dei robot (tela generata una volta) sui muri degli uffici, del covo e sopra le fornaci.
- Dentro la fabbrica: niente pioggia, nebbia scura da interno, sole e cielo smorzati (`inFab` in fuori.js).
- Il vecchio portale col cartello nel piazzale è tolto (due insegne sovrapposte). Le due fabbriche di sfondo che stavano sopra la nuova sono spostate.
- **La mappa** (mappina e M): adesso disegna le impronte vere di tutti i palazzi (`impronte`), i muri e le macchine della fabbrica, i nomi delle stanze. La mappa si allarga a ovest fino a x = -241.
- Da fare ancora qui: passerelle percorribili, robot impazziti di guardia nel covo, ondate che partono dalla fabbrica.

**Lucidus — fase 3: grafica e animazioni** (fatto, provato)
- Colpito, il nemico va indietro col busto (`ferT`) e la lampadina sfarfalla forte; ogni nemico ha la luce finta della lampadina sul pavimento (un disco additivo, `pozza`), che si spegne con lui.
- Il direttore arriva a teatro: tre passi negli ultimi 3 secondi (tonfo, polvere dal soffitto, la torcia che manca, la scossa che cresce), poi il lampo e la scossa grande quando sfonda.
- Segno sul mirino a ogni colpo (bianco, giallo in testa, rosso ruotato quando lo spegni) e numeri del danno discreti che salgono dal punto colpito (pochi sul telefono).
- La scossa della camera passa da `ctx.corpo.scuoti` (corpo.js): con «il passo muove la visuale» spento è più debole. Scuotono: i colpi presi, le esplosioni vicine, i passi del direttore.

**Mondo fuori — fase 4: occhio, bordi, distruzione** (fatto, provato)
- L'occhio nel cielo è più alto (`OCCHIO` = 40° circa): si vede sopra i palazzi da ogni strada.
- **Niente muri invisibili**: a fine costruzione la pianta si scandisce a mezzo metro (`bordi`); ogni lato dove si cammina e accanto non si può, senza un palazzo o un ostacolo entro 2 m, prende una recinzione vera (new jersey, rete a rombi, filo spinato, cartello «ZONA ROSSA · oltre questa rete l'occhio non vede») e una frase quando ti avvicini. Le stesse linee rosse tratteggiate sono sulla mappa. Esclusi la rampa, la chiesa e il belvedere (hanno già muri e parapetti).
- **La valle della Edward si cammina tutta**: i palazzi della valle sono diventati ostacoli veri (collider dalle impronte), non più strade con muri invisibili ai lati; le case visitabili tengono i loro muri. Restano 10 tratti di recinzione: il perimetro della valle e quattro angolini.
- **Si rompe** (`rovine.js`): barili rossi che esplodono a catena; casse (teste o colpi); vetrine ai pianterreni (si frantumano); carcasse d'auto che prendono fuoco sotto metà vita, bruciano e saltano; cavi scoperti nelle pozze che scottano (spara alla centralina per spegnerli); assi inchiodate sulla porta laterale del magazzino e sulla porta del covo (si sfondano, si passa). Le granate e la mazza rompono tutto (`stanza.esplosione`, `stanza.impatto`).
- Da fare: muri dei cortili a mattoni con buchi veri, lampioni e insegne che cadono.

### Notte del 4 dicembre · fase 4b — fuori: i robot impazziti, i covi, l'assedio, il cantiere
- **I banditi sono robot impazziti** (fuori.js, `nuovoBandito`): stessa sagoma (le parti, i colpi per pezzo, la mischia restano), ma
  lamiera rattoppata (tela `latta`: piastre, bulloni, ruggine, nastro; metallo *poco* metallico perche' la scena non ha mappa
  d'ambiente: col metallo vero venivano neri), testa a scatola con **schermo-faccia** (6 facce disegnate una volta: occhi diversi,
  X, ERR, ciclope, spirali, ? ?), antenna col led, altoparlanti, nastro sullo schermo crepato; chi aveva il cappuccio o la cuffia
  li tiene. Si **inchiodano a scatti** (`b.tic`/`b.blocco`), la testa fa tic, lo schermo cambia faccia e sfarfalla; **voce rotta**
  (WebAudio, bip quadrati) e una frase ogni tanto (`FRASI_R`). Colpiti: **scintille e gocce d'olio** (`SCINTR`, `sprizzo` al posto
  del sangue), i monconi sono fili di rame. Morti: **lo schermo si spegne come un televisore vecchio** (riga, punto, buio).
  Perche': il prompt chiede robot "rotti, rattoppati, con schermi al posto della faccia"; tenere lo scheletro dei banditi vuol dire
  tenere tutta la mischia (afferra, strappa, lancia) gia' collaudata.
- Corretto un difetto vecchio: all'aperto l'aggiornamento dei banditi si fermava se nessuno era "attivo", quindi chi moriva fuori
  restava a mezz'aria: ora chi cade o si spegne finisce di farlo.
- **Covi degli hacker** nelle case (tipo `covo`, ~40%): il banco lungo coi monitor storti (4 pagine della tela schermo di edward.js,
  `teleRobot()` esportata e condivisa: una tela sola), tastiere, server coi led, cavi per terra, lattine, la poltrona sfondata
  girata verso gli schermi, i muri scritti fino al soffitto; la lampada della stanza diventa verde.
- **Le guardie**: quelle della Edward ora vedono e sparano anche all'aperto (`b.fuori`); 5 robot nuovi nell'ala nord (il covo, gli
  uffici), accucciati.
- **L'assedio** (fuori.js): ogni 5 minuti all'aperto (la prima dopo 4) suona la **sirena**; i robot arrivano dalle **recinzioni della
  zona rossa** (`bordi`), di corsa (e scivolano lungo i muri; chi resta incastrato rispunta altrove), con qualche margherita.
  Contatore in alto (ondata, robot rimasti, record), record in `kaoss/fuori-ondate`. Respinta: teste di margherita. Dalla 3ª i
  corazzati; **ogni 5ª il CAPOCANTIERE**: due volte piu' grande, scende dal cielo (la terra trema), a meta' vita si infuria (schermo
  rosso, spara il triplo). Morto con l'assedio in corso: si ricomincia dalla prima. Tutto col dt; la sirena e' WebAudio (il menu
  sospende l'AudioContext).
- **Il cantiere** (mondo.js, come in Lucidus): B accende e sceglie (torretta → sacchi → spento), davanti il **fantasma** verde/rosso,
  V mette. Le cose messe hanno la **vita con la barra** sopra; le rompono le esplosioni e i robot dell'assedio che ci passano;
  F sopra: **ripara** (2 teste) se rotta, se no **riprendi**. Sul telefono: il tasto METTI di prima, col fantasma sempre visibile.

### Notte del 4 dicembre · fase 5 — fuori: furtività, allarme, eventi
- **Spegnimento alle spalle**: dietro un robot che non ti vede (o che dorme), F gli apre lo sportello della schiena e si spegne in
  silenzio (nel covo fa meno rumore di un corpo che cade). Sul telefono compare il tasto SPEGNI solo quando si puo'. Il capocantiere no.
- **L'allarme**: all'aperto ogni sparo (+4) e ogni esplosione (+14) lo alzano, scende da solo; si vede sotto la mappa sopra il 15%;
  a 100 la sirena suona subito. Perche': lega la furtivita' all'assedio (sparare tanto ha un prezzo).
- **Gli eventi** ogni 3-4 minuti all'aperto, fuori dall'assedio: una **crepa nel cielo** da cui piovono teste di margherita per 7
  secondi (il messaggio dice da che parte), o **uno sciame** di margherite che ti ha sentito.
- Gia' c'erano e restano: il giorno e la notte (il sole in dieci minuti, la canzone fa notte). Non fatti stanotte: tetti e
  arrampicate, coperture, banco delle armi.

### Notte del 4 dicembre · controllo finale
- Provato nel pannello: fuori su desktop e telefono (375×812: il contatore dell'assedio va sotto la mappa, a destra; il tasto SPEGNI
  compare solo quando si puo'), Lucidus si carica pulito. `__texCache.ok` vero, nessun errore nuovo in console.
- Salvataggi rimessi com'erano (`kaoss/fuori-mondo` all'originale; tolti `kaoss/lucidus-conto`, `kaoss/lucidus-record`,
  `kaoss/fuori-ondate` e i record del labirinto del giorno nati dalle prove).
- Copie di prima stanotte (scratchpad della sessione): gioco2, fuori, missioni, mondo.

### 4 dicembre · giro di rifinitura estetica (Edward, robot, covi)
- **La sala dei giganti non e' piu' nera**: dentro la fabbrica la luce d'ambiente diventa quella fredda dei lucernari (cielo
  grigio-azzurro, pavimento che rimanda caldo) invece di spegnersi; foschia piu' chiara; la luce della fornace c'e' sempre (anche
  sul telefono), quella grande della sala su desktop. **Lame di luce** dai lucernari (piani incrociati additivi, una tela sola) e
  **la polvere** che ci galleggia dentro (Points).
- **La sala vissuta**: sporco alla base di tutti i muri (dentro e fuori), macchie d'olio lucide, tubi sul muro sud e ovest coi
  giunti, quattro calate con valvola a volantino e manometro, cavi che pendono a catenaria fra le travi, catene coi ganci, cartelli
  consumati (PERICOLO · GIGANTI CHE SOGNANO, VIETATO SVEGLIARE IL GIGANTE, LA PRESSA NON PERDONA, REPARTO 9), bidoni a gruppi (uno
  rovesciato), paletti gialli e neri davanti alle presse, pezzi di gigante scartati (una testa rovesciata, una mano, un piede).
- **La facciata da fuori**: la ruggine che cola, i fari sul portone col loro cono e la pozza, tre ventole, la scala di ferro alla
  porticina della passerella, i tubi che escono dal muro, la banchina di carico con la serranda piccola.
- **I robot hanno un corpo da macchina**: ginocchia e gomiti a sfera, caviglie di ferro, sportello sul petto col **nucleo acceso**
  (verde, rosso o azzurro; si spegne quando muore), la batteria sulla schiena; su desktop i pistoni sulle cosce e i cavi dalla nuca.
  Tolti i lacci, la zip, le tasche: i pezzi per robot restano circa gli stessi. **Il capocantiere** e' giallo da cantiere, con due
  scarichi che fumano (scintille quando e' infuriato) e il lampeggiante in testa.
- **I covi**: scritte attenuate (prima erano carta da parati), cavi veri che serpeggiano per terra, il riflesso verde degli schermi
  sul muro. Il fantasma del cantiere e' piu' trasparente.

## La citta' della valle Edward, vissuta (notte, dopo la rifinitura)
- **Strade** (`fuori.js`, blocco "LE STRADE OPERAIE, VISSUTE"): marciapiedi con cordolo (interrotti agli incroci), strisce consumate, tombini, auto lasciate accostate, cassonetti con sacchi, lampioni con alone, cavi tesi fra le facciate (solo se trova i due muri), manifesti, targhe delle vie (VIALE EDWARD, VIA DELLE PRESSE, VIA DEI FORNI, VIA DEI BINARI), 22 pozze. Lungo i binari: rotaie, traversine, vagone merci con la porta aperta.
- **Piazzale** (blocco "IL PIAZZALE, VISSUTO"): garitta del custode con sbarra alzata, strisce gialle dei posti camion, rimorchio senza motrice, bancali coi sacchi, due torri faro, bidone che brucia.
- Tutto fuso nel cantiere (nessuna mesh in piu', nessuna luce vera in piu': le luci sono aloni). Collider su tutto quello che sta in strada.
- Perche': la valle era strade vuote fra palazzi; ora si legge come un quartiere operaio abbandonato. Telefono: ~44 fps nel test, texture ok.
- Backup: scratchpad `fuori.prima-piazzale.js`.

## Lucidus: le casse si aprono (E / tocco)
- `gioco2.js`: casse e armadietti (non i carrelli) si registrano in `ctx.interact` (`regCassa`/`sregCassa`, tolti quando si rompono o la cella si scarica, rimessi al reset dell'hub). `apriCassa(o)` entro 2.4 m = `rompiCassa` (stesso bottino). Computer: **E** sulla cassa davanti (`cassaDavanti`, 2.2 m, davanti agli occhi) con la scritta "E · apri la cassa". Telefono: si **tocca** la cassa (passa da `onTap` di main.js, che da vicino da' la precedenza alla cosa da usare invece dello sparo), scritta "tocca la cassa: aprila".
- Perche': rompere a pugni o a colpi era l'unico modo, e sul telefono era scomodo. Romperle resta possibile.
- Backup: scratchpad `gioco2.prima-casse-E.js`.

## Maxischermo e ritmo delle margherite
- Maxischermo (`fuori.js`, LO SCHERMO GIGANTE): era largo 36 m a y 24.5; i palazzi dell'anello (agli angoli 0.68 e -0.68 rad, alti fino a 22 m) ci entravano dentro ai due lati, e il video si vedeva spezzato e sovrapposto. Ora SW 28, SYc 30.6: il bordo basso (22.7) sta sopra i loro tetti. Backup: scratchpad `fuori.prima-schermo.js`.
- Ritmo: assedio primo a 100 s (era 240), poi ogni 140 s (era 300); eventi primo a 45 s (era 150), poi ogni 70-110 s (era 180-240); lo sciame e' piu' probabile (60%) e di 9 margherite (6 su telefono). Richiesta dell'artista: "le margherite e le loro ondate devono venire spesso".

## PUNTO DI ARRESTO — LEGGERE PRIMA DI TUTTO
- **Ordine dell'artista:** niente idee di iniziativa propria. Niente "quaderno/libro di Edward", niente pagine da raccogliere o trovate simili. Si fa solo quello che chiede lui (§3a di `PROMPT-OPENWORLD.md`): la città perfetta, gli interni curati con una piccola quest per casa, e tutto quello che al gioco manca.
- Il quaderno di Edward e le quest delle case di prova sono stati **tolti**: `missioni.js` e `fuori.js` sono tornati ai backup, e restano solo le correzioni richieste. Sintassi ok.
- **Restano (fatte e provate):**
  - maxischermo 28 m sopra i tetti, senza compenetrazioni;
  - margherite e ondate piu' frequenti;
  - casse di Lucidus apribili con E e col tocco;
  - spazio nel campo di Charles (spiaggia).
- Salvataggi rimessi come all'inizio. Niente commit.
- **Superato (dicembre 2026):** "gli interni curati con una piccola quest per casa" non vale più. Ordine dell'artista: niente interni camminabili. Le porte con la lampada rossa portano, dopo un caricamento, in una stanza del sito corrotta e vuota (vedi sotto).

## Open world, dicembre 2026 (PROMPT-OPUS-OPENWORLD.md)
- **Porte**: niente case visitabili. Le porte con la lampada rossa fanno vedere un caricamento e poi una stanza del sito, corrotta e vuota. `interni.js` e `aperto.js` sono stati tolti (i due boss e la navigazione BFS sono passati in `giganti.js`).
- **`abbellimenti.js`** (nuovo): rifinisce la città della valle zona per zona, Edward Industries compresa (insegne, dettagli sulle facciate e in strada). Le texture della valle si disegnano dal vivo: `VERSIONE_TEX` di fuori è 3, quindi non serve ricuocere.
- **Auto ferme distruttibili**: sono istanziate e si rompono a colpi come le rovine (`rovine.js`).
- **`giganti.js`** (nuovo), agganciato in `fuori.js` (`GI`, `window.__fuori.GI`):
  - **La Madre**: margherita alta circa 19 m su 4 zampe con IK e piedi piantati. Lancia semi (dischi rossi dove cadono; a volte nasce una margherita) e salta, con un'onda d'urto all'atterraggio (si evita saltando). Si colpisce nei petali, poi nel disco. Quando è a metà vita chiama le margherite.
  - **Il Ragno**: macchina su 6 zampe con andatura a treppiede. Ha un laser che prima mira con una linea sottile e poi spara un raggio spesso. I 3 serbatoi esplodono e gli occhi fanno molto danno. A metà vita chiama i rampicanti.
  - Morte: crolla in 3 s con esplosioni. Il relitto affonda dopo 40 s e viene tolto. Il boss sparisce anche se il giocatore muore o si allontana oltre 260 m.
  - **Rampicanti**: aspettano sulle facciate che danno sulla strada, scendono, saltano giù, corrono e mordono. Si muovono tra un'ondata e l'altra: al massimo 4 insieme sul computer e 2 sul telefono (6 e 3 durante le ondate).
  - Le ondate dell'assedio chiamano un boss quando n%3 == 0 e n%5 != 0.
  - La navigazione BFS (`GI.dir`) la usano anche i robot banditi per girare intorno ai palazzi.
- **Mani**:
  - `guerra.js`: i guanti delle armi sono di cuoio (texture disegnata, usata anche come bump), con la manica del cappotto e il polsino rosso su pistola e revolver.
  - `mischia.js`: maniche di stoffa più spesse, polsino rosso e mani più grandi. Il pollice si chiude sopra le dita nel pugno. Le pose di guardia, pugno e presa sono state riviste, così le mani non spariscono dietro il corpo afferrato.
- Il menu (`missioni.js`) spiega le porte e i giganti.
- **Schermata d'attesa** (`attesa.js`, immagini in `kaoss3d/attesa/`): ogni caricamento mostra un'illustrazione dell'archivio con il suo nome, un racconto breve, un consiglio per il posto dove si va e l'occhio che gira in basso a destra. Vale per l'apertura della pagina (sopra il codice che scorre), per le porte che aprono una stanza ancora da costruire (`ctx.entra`, `popstate`) e per le stanze corrotte (in versione malata, con le lettere guaste). Resta su almeno 2,6 s e si chiude solo dopo che la stanza nuova è stata disegnata sotto. Se l'attesa dura, l'illustrazione cambia ogni 14 s. Le immagini sono copie da 1100 px (50–265 KB); la 7 e la 12 non ci sono. I testi stanno in cima ad `attesa.js`.
- Limiti: le zampe dei boss possono compenetrare i palazzi. Gli fps sul telefono vanno misurati su un telefono vero, perché il pannello di prova non fa testo. Niente commit.

## Telefono, città che marcisce, corridoio e bestie (dicembre 2026)
- **Comandi del telefono** (`comandi.js`): una sola interfaccia per tutto il 3D. Due modi, si sceglie dal menu: *classico* (levetta a sinistra, si trascina a destra per guardare, tasto di fuoco grande) o *giroscopio* (si guarda muovendo il telefono e si spara toccando lo schermo).
- **Il braccio** (`guanto.js`, `guerra.js`): manica e polso rifatti; la mano resta nell'inquadratura anche con lo schermo largo.
- **Lo schermo in piazza**: manda i video di Memorie del Cosmo, non quelli di liminal.
- **La presa nella città** (`mischia.js` + `prese` in `notte04/nemici.js`): afferrare, usare come scudo, lanciare, strappare in due.
- **La festa succede una volta sola**: dopo, in giro ci sono solo margherite. Ogni ripetitore preso fa salire `S.livello` (vita e velocità dei nemici, ondate, meno cure) e la rovina (`notte04/rovina.js`, uniform `uRov` in `luce.js`: luci che saltano, muffa, edera, radici, occhi, margherite giganti).
- **Il finale**: con tutti i ripetitori si apre la Edward Industries (`valle()` in `citta.js`, `fabbrica()` in `partita.js`): vasche, presse, tre turni, poi Edward.
- **Il corridoio del bunker** (`bunker-corridoio.js`): una passerella sopra la piazza, fatta con lo stesso motore della città. Dietro il vetro c'è la città com'è nella tua partita. Niente armi, niente stomaco, niente margherita che si alza; il cabinato resta.
- **L'hangar** (`branco.js`): conigli, ragni, lumache e sagome di margherita. Ognuno ha un raggio e gli altri lo aggirano: 6000 passi di prova, zero compenetrazioni.
- **La margherita nuova** (`margherite-vive.js`, `schiera()`): la stessa della città, in un disegno solo; sta nell'hangar e nella cameretta.
- **Trappola**: `pow()` con una base appena negativa dà NaN, e l'alone fa diventare nero tutto lo schermo. Negli shader si usa `pw()` di `luce.js`.
- **Trappola**: le texture cotte sono contate per stanza. Se si toglie o si aggiunge un `canvas()` serve `salta(n)` oppure si alza `VERSIONE_TEX`.

## La canzone è l'orologio (23 dicembre 2026)
- **Il primo ripetitore** (`notte04/festa.js`): si attacca l'antenna e tg0 parte **dall'inizio**. La batteria entra a 11 secondi e mezzo e ballano; a 46 secondi sono tutte margherite. Due secondi e mezzo di sguardo con la musica sott'acqua, poi **sono tutte nemiche, nessuna scappa** (`scatena`, `assale`).
- **Prendere un ripetitore dura quanto la sua canzone** (`S.canzone`, `CANZONI`): il primo tg0, poi corre il coniglio, margherita, dio, satan (dalla radio, sempre più lunghe). Per cambiarle basta quella lista. Se ti allontani per 14 secondi o cadi, la canzone si spegne e si ricomincia.
- **Tre armi da subito** (`TRE` in `partita.js`): pistola, mitra, fucile.
- **I video**: con la città in pace stanno sullo schermo della piazza. Dal primo ripetitore lo schermo mostra l'occhio e i video vanno in onda a tutto schermo nelle transizioni (`transizione.js`), quando un ripetitore è preso; alla fine il corto intero. Un tocco li salta.
- **Quanti** (`S.quota`): si parte con circa metà della gente e si aumenta solo se i fotogrammi vanno lisci; se rallenta si scende.
- **La margherita** (`notte04/margherita.js`): modello nuovo, tre misure (vicino computer, vicino telefono, lontano). Da vicino al massimo 16 (7 sul telefono), le altre leggere. Vertici in comune.
- **Hangar** (`branco.js`): la metà delle creature; i ragni camminano sui muri veri, misurati una volta in `hangar-muri.js` (se cambia il modello dell'hangar va rifatto).
- **Trappola**: un solo pixel NaN sfocato dall'alone annerisce lo schermo. Adesso lo ferma il passaggio dell'alone in `main.js`.
