# Il sito 3D — piano a blocchi

Il sito 3D è la terza forma del sito, accanto al **sito classico** (`sito.html`),
al **sito 2D** (`museo.html`) e al **sito desktop** (`desktop/index.html`).
Si entra da liminal.exe → «Sito 3D». Oggi esiste un solo pezzo: **Radio KaOsS 3D**
(`radio-kaoss.html` + `kaoss3d/`), con la sala e la **stanza del live** (porta LIVE tra gli spot e le canzoni).

L'idea: rifare in 3D lo stesso giro del gioco 2D — un **hub** (il corridoio)
con le porte delle stanze — ma con le regole del 3D che già funzionano in
Radio KaOsS.

---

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
