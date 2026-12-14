/* ============================================================
   I DISEGNI DEL MONTATORE — quelli che il programma monta a tempo.
   Sono scene di liminal/storia.js (disegni fatti di caratteri,
   animati). Per aggiungerne uno: scrivi la scena in storia.js,
   mettila in PER col suo numero, e aggiungi qui una riga.
     n:     il numero (o il nome) della scena in storia.js
     nome:  come si chiama nella lista
     ruolo: 'inizio' (apre il pezzo), 'fine' (lo chiude), o niente
   RADIO: nei ritornelli (dove il pezzo e' piu' forte) entra
   Radio KaOsS live, la bocca di codice che canta e diventa occhio.
   ============================================================ */
window.DISEGNI = [
  { n: 'porta', nome: 'la porta', ruolo: 'inizio' },
  { n: '27', nome: 'il ragno nella tempesta' },
  { n: '30', nome: 'il castello sospeso, il viandante' },
  { n: '26', nome: "l'angelo seduto col coniglio" },
  { n: '32', nome: 'la bambina col coniglio' },
  { n: '31', nome: 'le tre facce che sanguinano' },
  { n: '33', nome: 'la processione nella bocca' },
  { n: '24', nome: "l'isola-donna, la lumaca, il ragno" },
  { n: '36', nome: 'la maschera da maiale' },
  { n: '35', nome: 'la donna che balla fra le tartarughe' },
  { n: '08', nome: 'il coniglio nella tela' },
  { n: '07', nome: 'il coniglio che vola' },
  { n: '34', nome: 'la donna dei fili' },
  { n: '29', nome: "l'uomo che prega fra le ossa" },
  { n: '37', nome: 'i due conigli' },
  { n: 'bocca', nome: 'la bocca (la fine)', ruolo: 'fine' }
];
window.RADIO = { nome: 'Radio KaOsS live · la bocca, l\'occhio' };
