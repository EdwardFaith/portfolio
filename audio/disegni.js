/* ============================================================
   I DISEGNI DEL MONTATORE — quelli che il programma monta a tempo.
   Sono scene di liminal/storia.js (disegni fatti di caratteri,
   animati). Per aggiungerne uno: scrivi la scena in storia.js,
   mettila in PER col suo numero, e aggiungi qui una riga.
     n:     il numero (o il nome) della scena in storia.js
     nome:  come si chiama nella lista
     ruolo: 'inizio' (apre il pezzo), 'fine' (lo chiude), o niente
     umore: 'calmo', 'inquieto' o 'violento': lo stile del pezzo sceglie quali
            escono piu' spesso (una musica pesante preferisce i violenti)
   RADIO: nei ritornelli (dove il pezzo e' piu' forte) entra
   Radio KaOsS live, la bocca di codice che canta e diventa occhio.
   ============================================================ */
window.DISEGNI = [
  { n: 'porta', nome: 'la porta', ruolo: 'inizio' },
  { n: '27', nome: 'il ragno nella tempesta', umore: 'violento' },
  { n: '30', nome: 'il castello sospeso, il viandante', umore: 'inquieto' },
  { n: '26', nome: "l'angelo seduto col coniglio", umore: 'calmo' },
  { n: '32', nome: 'la bambina col coniglio', umore: 'inquieto' },
  { n: '31', nome: 'le tre facce che sanguinano', umore: 'violento' },
  { n: '33', nome: 'la processione nella bocca', umore: 'violento' },
  { n: '24', nome: "l'isola-donna, la lumaca, il ragno", umore: 'calmo' },
  { n: '36', nome: 'la maschera da maiale', umore: 'violento' },
  { n: '35', nome: 'la donna che balla fra le tartarughe', umore: 'inquieto' },
  { n: '08', nome: 'il coniglio nella tela', umore: 'violento' },
  { n: '07', nome: 'il coniglio che vola', umore: 'calmo' },
  { n: '34', nome: 'la donna dei fili', umore: 'inquieto' },
  { n: '29', nome: "l'uomo che prega fra le ossa", umore: 'violento' },
  { n: '37', nome: 'i due conigli', umore: 'inquieto' },
  { n: 'bocca', nome: 'la bocca (la fine)', ruolo: 'fine' }
];
window.RADIO = { nome: 'Radio KaOsS live · la bocca, l\'occhio' };
