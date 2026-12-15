/* ============================================================
   I DISEGNI DEL MONTATORE: i nomi e gli umori delle scene di liminal.exe.
   Il montatore usa SEMPRE TUTTE le scene di liminal/storia.js (le chiede
   a storia.js): qui c'e' solo come si chiamano e che umore hanno. Una
   scena nuova entra da sola anche se qui non c'e' (si chiama "scena N").
     n:     il numero (o il nome) della scena in storia.js
     nome:  come si chiama nella lista
     ruolo: 'inizio' (apre il pezzo), 'fine' (lo chiude), o niente
     umore: 'calmo', 'inquieto' o 'violento': lo stile del pezzo sceglie quali
            escono piu' spesso (una musica pesante preferisce i violenti)
   Dal pannello DISEGNI si puo' togliere una scena dal montaggio.
   RADIO: nei ritornelli e nei drop entra Radio KaOsS live, la bocca di
   codice che canta e diventa occhio.
   ============================================================ */
window.DISEGNI = [
  { n: 'porta', nome: 'la porta', ruolo: 'inizio', umore: 'calmo' },
  { n: '05', nome: 'la risalita: il ragno sale verso il cielo', umore: 'inquieto' },
  { n: '06', nome: 'la sagoma prende un coniglio', umore: 'inquieto' },
  { n: '07', nome: 'il coniglio prende il volo', umore: 'calmo' },
  { n: '08', nome: 'preso dal ragno: la tela', umore: 'violento' },
  { n: '09', nome: 'il loop eterno', umore: 'inquieto' },
  { n: '10', nome: 'Icaro: il bambino con le ali, il sole, il mare', umore: 'inquieto' },
  { n: '11', nome: 'la strega', umore: 'inquieto' },
  { n: '12', nome: 'la tavola: le tre ragazze, il clown', umore: 'violento' },
  { n: '13', nome: 'il bambino clown che urla', umore: 'violento' },
  { n: '14', nome: 'la donna del bosco', umore: 'inquieto' },
  { n: '15', nome: "l'incappucciato sul sentiero", umore: 'calmo' },
  { n: '16', nome: 'il televisore nel bosco', umore: 'calmo' },
  { n: '17', nome: 'gli uomini-lampione nella cattedrale', umore: 'calmo' },
  { n: '18', nome: 'la processione verso la piramide di luce', umore: 'calmo' },
  { n: '19', nome: 'la grotta dipinta', umore: 'calmo' },
  { n: '20', nome: 'la strada in rovina, le teste a margherita', umore: 'inquieto' },
  { n: '21', nome: 'la donna fra le rovine', umore: 'inquieto' },
  { n: '22', nome: 'sopra la città che brucia', umore: 'violento' },
  { n: '23', nome: 'le torri sulla costa', umore: 'inquieto' },
  { n: '24', nome: "l'isola-donna, la lumaca, il ragno", umore: 'calmo' },
  { n: '25', nome: 'la natura morta', umore: 'calmo' },
  { n: '26', nome: "l'angelo seduto col coniglio", umore: 'calmo' },
  { n: '27', nome: 'il ragno nella tempesta', umore: 'violento' },
  { n: '29', nome: "l'uomo che prega fra le ossa", umore: 'violento' },
  { n: '30', nome: 'il castello sospeso, il viandante', umore: 'inquieto' },
  { n: '31', nome: 'le tre facce che sanguinano', umore: 'violento' },
  { n: '32', nome: 'la bambina col coniglio', umore: 'inquieto' },
  { n: '33', nome: 'la processione nella bocca', umore: 'violento' },
  { n: '34', nome: 'la donna dei fili', umore: 'inquieto' },
  { n: '35', nome: 'la donna che balla fra le tartarughe', umore: 'inquieto' },
  { n: '36', nome: 'la maschera da maiale', umore: 'violento' },
  { n: '37', nome: 'i due conigli', umore: 'inquieto' },
  { n: 'occhio', nome: "l'occhio che si apre (ci si cade dentro)", umore: 'inquieto' },
  { n: 'tela', nome: "l'occhio verde e la tela", umore: 'inquieto' },
  { n: 'bocca', nome: 'la bocca (la fine)', ruolo: 'fine', umore: 'violento' }
];
window.RADIO = { nome: 'Radio KaOsS live · la bocca, l\'occhio' };
