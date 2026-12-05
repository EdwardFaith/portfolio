# Prompt per Opus — il sito 3D: bello da vedere, nemici e boss nuovi, il corpo del giocatore, gli interni da zero

Lavori nel repo `portfolio`, cartella `kaoss3d/`. Il sito 3D è three.js 0.160 in moduli ES, **senza bundler**. Il mondo esterno è `kaoss3d/fuori.js` (gruppo `g` a Y=-420, valle YE=-14). Si prova con il server di `.claude/launch.json` (nome `kaoss`, porta 8092): `http://localhost:8092/radio-kaoss.html?stanza=fuori&v=N` (cambia N per ricaricare i moduli; le altre stanze con `?stanza=NOME`).

## Cosa vuole l'utente (solo questo)
Un gioco **bello da vedere**. Quindi solo:
1. **Gli interni delle case di "fuori" rifatti da zero.**
2. **Migliorie estetiche** del mondo aperto.
3. **Nemici nuovi e fatti bene**, e **boss nuovi** fatti bene.
4. **Il corpo del giocatore rivisto in tutto il sito 3D**, soprattutto **le mani** e **le animazioni dei colpi (pugni) e delle prese (afferrare)**: ora fanno schifo.

**La distruttibilità che c'è già VA BENE E RESTA COM'È**: `rovine.js` (le carcasse d'auto che prendono fuoco e saltano, i barili, le casse, le cose per strada che bloccano il passaggio e si rompono), i corpi, tutto quello che già si rompe. Non toglierla, non indebolirla, non rifarla. Le auto ferme disegnate in `fuori.js` (funzione `auto()`, fuse nella geometria) oggi non si rompono: rendile distruttibili come le carcasse di `rovine.js` (stesso comportamento: fuoco, esplosione, relitto), senza appesantire il telefono.

**NON fare**: niente sistema di distruzione NUOVO (quello di `aperto.js`: facciate, pannelli, insegne, condizionatori), niente quest nelle case, niente banco delle armi, niente ripari, niente tetti percorribili, niente sistemi di gioco nuovi che non siano nemici e boss.

## Regole del progetto (rispettale tutte)
- Fai solo quello che c'è in questo prompt. Gli altri file `PROMPT-*.md` della cartella NON vanno eseguiti. **L'occhio nel cielo non va tolto né cambiato.**
- Niente commit: li fa l'utente.
- Sulla macchina non ci sono node né python: modifica con l'Edit tool (perl solo se serve, attento ad apostrofi e `${...}`).
- Mai un commento `//` a metà di una riga di codice che continua dopo.
- Il telefono deve restare leggero: texture con `document.createElement('canvas')`, InstancedMesh o geometrie fuse (`cantiere()` in fuori.js), poche luci vere.
- Il menu Esc mette in pausa: per i tempi usa il `dt` dell'update, non `setTimeout`.
- Lucidus e "fuori" restano separati.
- Controllo sintassi di un modulo: nella pagina `await import('/kaoss3d/FILE.js?chk=' + Date.now())` (mai main.js).
- A fine lavoro rimuovi le chiavi `localStorage` `kaoss/...` create dai test (non toccare `kaoss/mani` e `kaoss/mani2`).
- Messaggio finale in italiano e onesto, **con screenshot** di quello che hai fatto (gli interni, i nemici, i boss, le mani nei colpi e nelle prese).

## Stato attuale (da sapere prima di iniziare)
- **Da tenere così**: in `missioni.js` `const LAVORI_ON = false;` spegne le vecchie quest (faro, ripetitori, nido); il gigante della Edward resta e rinasce. In `mondo.js` il robot negoziante racconta la premessa (`PREMESSA`: Edward White ha ucciso Dio, la realtà ha smesso di apparire com'era, Dio è morto ed Edward è scomparso). In `fuori.js` `palazzoCitta` non mette più palazzi davanti al grande schermo (zona x 12..36, z -21..21): verificato, lo schermo è libero.
- **Le auto** di `fuori.js` sono state rimesse com'erano in origine (ferme, fuse nella geometria); `rovine.js` non è mai stato toccato e le sue carcasse d'auto si rompono come prima. L'ultima modifica non è stata ricaricata nel browser: **controlla per prima cosa che "fuori" si carichi senza errori e che le auto si vedano**, poi rendile distruttibili (vedi sopra).
- **`kaoss3d/aperto.js`**: file scritto ma mai collegato né provato, pieno di cose che l'utente ora NON vuole (distruttibilità, quest delle case, banco armi, ripari, tetti). **Non collegarlo così com'è.** Puoi prenderne le parti estetiche e i due boss (la Madre delle margherite, il Ragno di ferro: modelli, attacchi, barra `.kl-boss`) come punto di partenza, poi cancella il file o lascia solo quello che usi davvero. Ha un bug noto: `nascondiDopo` usato prima di essere dichiarato.
- **Gli interni attuali** (blocco CASE in `fuori.js`, `window.__case`) sono brutti: carta da parati a macchie arancioni giganti, soffitto che sembra roccia, stanze vuote con oggetti senza senso, una sola lampadina e tutto marrone. Dentro c'è anche l'impalcatura delle quest (`QUEST_CASA`, `casa.quest`, lo stanzino `casa.retro` con porta a cerniera, lucchetto e collider, i materiali clonati per la quest "ripara", la cassaforte solo in alcune case, il pezzo in `inCasa` per lo stanzino): **va tolta** insieme al rifacimento.

## Compito 1 — gli interni delle case, da zero
- Rifai da zero l'interno di ogni casa del blocco CASE (tipi: casa, bottega, officina, covo; il covo è il meno peggio, ma rifallo anche lui al livello degli altri).
- Pareti da interno vere: intonaco o carta da parati con disegno piccolo (≈0,5 m), colori diversi da casa a casa, battiscopa, prese, interruttori, macchie d'umidità, quadri. Soffitto da interno (intonaco, portalampada, una crepa). Pavimenti diversi (parquet, piastrelle, cemento).
- Arredi riconoscibili, appoggiati a terra e contro i muri, **senza compenetrazioni e senza niente che fluttua**:
  - casa: letto, comodino, armadio, tavolo con sedie, divano, tappeto, mensole, tv vecchia;
  - bottega: bancone, cassa, scaffali con merce, scatoloni, insegna interna;
  - officina: banco da lavoro, attrezzi appesi, pneumatici, macchie d'olio, lampada da officina;
  - covo dei robot: schermi accesi, cavi a terra, scritte sui muri, lattine, materassi.
- Luce curata per tipo (calda, fredda, al neon), la luce che entra dalla porta; poche luci vere, il resto emissivo.
- I collider degli arredi devono permettere di girare per la stanza (raggio del giocatore 0,42).
- Togli l'impalcatura delle quest (vedi sopra). La cassaforte esistente: decidi tu se tenerla come semplice oggetto, senza quest.
- Fai uno screenshot dentro almeno una casa per tipo (`window.__case[i].loc(lx, lz)`, `ctx.viaggio.place(posizione, yaw, pitch)`).

## Compito 2 — migliorie estetiche del mondo aperto: un upscaling curato di TUTTA la mappa
Un **upscaling curato dell'intera mappa**, zona per zona, senza saltarne nessuna: la piazza del giudizio e lo schermo, la chiesa, via dei manifesti e il cortile, via delle ossa, il mercato e i vicoli, il quartiere dei neon, il belvedere e la rampa, **e anche tutta la zona della EDWARD INDUSTRIES** (la valle, viale Edward, via delle presse, via dei forni, i binari, il piazzale, le fabbriche, le ciminiere, gli interni dei capannoni). Ogni zona deve arrivare allo stesso livello di cura: più dettaglio, materiali e texture migliori, luce più bella, niente angoli vuoti o lasciati a metà. Fai uno screenshot di ogni zona prima e dopo.
Solo estetica, niente meccaniche:
- strade della città alta curate come la valle: marciapiedi, cordoli, cassonetti, cavi, targhe delle vie, pozzanghere;
- facciate varie: finestre rotte, murate, con le tende; balconi, condizionatori, insegne, saracinesche con graffiti;
- tetti pieni (solo da vedere): comignoli, antenne, serbatoi d'acqua, panni stesi;
- cyberpunk: neon, ologrammi, schermi pubblicitari, cavi e tubi sui muri, vapore dai tombini, droni, luci che sfarfallano;
- sporco e usura: crepe, erbacce, ruggine, carta mossa dal vento;
- luce: tramonto lento, finestre che si accendono, pozzanghere che riflettono;
- meteo: nebbia nella valle, vento che muove cavi e panni, pioggia che increspa le pozze;
- un punto di riferimento per zona e passaggi graduali fra le zone (nebbia e colore);
- suono: passi diversi per materiale, eco nei vicoli, rumori di zona;
- minimappa con i nomi delle vie;
- pulizia: niente oggetti che fluttuano o si compenetrano, nessuno schermo dentro un muro, nessun palazzo sospeso nel vuoto (fai un controllo automatico su tutti i palazzi e riporta i numeri).

## Compito 3 — nemici e boss nuovi, fatti bene
- Boss nuovi, giganti e mostruosi, oltre al gigante della Edward: arrivano con le ondate e si vedono da lontano (fari, sagoma sopra i tetti); modelli curati, animazioni di camminata e attacchi leggibili, punti deboli, barra della vita, morte spettacolare. Base possibile: i due boss di `aperto.js`.
- Nemici nuovi e più curati: modelli e animazioni migliori, comportamenti più intelligenti (girano agli incroci, non si incastrano: in `aperto.js` c'è un campo di direzioni BFS `dir(x, z)` da riusare), creature che si arrampicano sui palazzi, vita fra le ondate.
- Tutto deve funzionare anche sul telefono senza crollare di fps.

## Compito 4 — il corpo del giocatore, in tutto il sito 3D
- Rivedi il corpo in prima persona in **tutte** le stanze del sito 3D, non solo "fuori".
- Soprattutto **le mani** (modello, proporzioni, materiale, dita) e **le animazioni dei colpi** (i pugni, la combo, il terzo colpo che spinge) e **delle prese** (tieni premuto G: afferrare, tenere, lanciare). Devono avere anticipo, impatto, ritorno, peso; niente scatti o compenetrazioni con la camera.
- File da guardare: `mischia.js` (pugni e prese), `guerra.js` (armi e mani in prima persona), più `gioco1.js`, `gioco2.js`, `fuori.js`, `menu.js` dove si usano. Le chiavi `kaoss/mani` e `kaoss/mani2` sono dell'utente: non cancellarle.
- Mostra il risultato con screenshot in sequenza (colpo e presa).

## Verifica finale
- Desktop e telefono (preset mobile 375×812, poi ricarica): niente errori in console, fps accettabili, `__texCache.ok` se esiste.
- Lo schermo gigante resta libero: raycast dalla piazza (raggio 17 m, y 1,6) verso lo schermo (x 21,45, y 22,7..38,5, z -14..14), nessun palazzo deve coprirlo.
- Aggiorna `kaoss3d/PIANO-SITO-3D.md`. Pulisci le chiavi `kaoss/` dei test. Nessun commit.

## Backup
Copie dei file prima del lavoro sull'open world: `C:\Users\EMANUE~1\AppData\Local\Temp\claude\s\975078856195\scratchpad\` (`fuori.prima-openworld.js`, `missioni.prima-openworld.js`, `mondo.prima-openworld.js`, `rovine.prima-openworld.js`, `edward.prima-openworld.js`). La cartella temporanea può essere svuotata da un riavvio.
