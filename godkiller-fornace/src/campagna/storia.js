// ============================================================
// storia.js — la guerra contro la flotta di Dio, PRIMA che
// Edward White salga a ucciderlo. Sei Nove, soldato a contratto
// della Edward Industries: paga a missione.
// Cinque fronti, sempre piu in alto: i preti in fuga, il culto,
// la flotta, i cori celesti, oltre il cielo.
// Regola: testi corti. Una cosa per volta.
// ============================================================

(function (GK) {
  'use strict';

  var CONTATTI = {
    direttore: { nome: 'IL DIRETTORE', freq: '140.66' },
    commesso: { nome: 'IL COMMESSO', freq: '131.13' },
    sette: { nome: 'SETTE', freq: '107.07' },
    fanciullo: { nome: '???', freq: '???.??' },
    edward: { nome: 'EDWARD WHITE', freq: '140.66' },
    occhio: { nome: "L'OCCHIO", freq: '000.00' },
    nave: { nome: 'BORDO', freq: '001.00' },
    nove: { nome: 'NOVE' },
  };

  // ---------------------------------------------------------- fronti
  var FRONTI = [
    null,
    { n: 1, nome: 'IL CONFINE', sotto: 'i preti in fuga', palette: 'confine', col: '#ff9a2e' },
    { n: 2, nome: 'IL CULTO', sotto: 'la fede sotto terra', palette: 'culto', col: '#ff4a4a' },
    { n: 3, nome: 'LA FLOTTA', sotto: 'le navi di Dio', palette: 'flotta', col: '#ffd23a' },
    { n: 4, nome: 'I CORI', sotto: 'quelli che cantano', palette: 'cori', col: '#ffe0a0' },
    { n: 5, nome: 'OLTRE', sotto: 'dove il cielo finisce', palette: 'oltre', col: '#ff2a1a' },
  ];

  // ------------------------------------------------------- contratti
  // tipo: come si gioca. potere: cosa sblocchi. opz: secondario.
  var CONTRATTI = {
    c1: { id: 'c1', fronte: 1, tipo: 'INFILTRAZIONE', titolo: 'IL VESCOVO IN FUGA', paga: 3000,
      bersaglio: 'IL VESCOVO', brief: ['Un vescovo scappa verso una capsula.', 'Se suona l\'allarme, corre.', 'Uccidilo prima che parta.'] },
    c2: { id: 'c2', fronte: 1, tipo: 'ASSEDIO', titolo: 'IL DEPOSITO DI FERRO', paga: 5000, potere: 'stop', boss: true,
      bersaglio: 'IL CAPPELLANO DI FERRO', brief: ['Il deposito resiste.', 'Spezza la difesa del cortile.', 'Dentro c\'è il Cappellano.'] },
    s1: { id: 's1', fronte: 1, tipo: 'INSEGUIMENTO', titolo: 'IL CONFESSORE', paga: 2500, opz: true,
      bersaglio: 'IL CONFESSORE', brief: ['Sa i nomi di tutti.', 'Scappa appena ti vede.', 'Non deve arrivare al molo.'] },

    c3: { id: 'c3', fronte: 2, tipo: 'INFILTRAZIONE', titolo: 'IL MACELLO', paga: 5000,
      bersaglio: "L'INQUISITORE", brief: ['Il culto vive sotto il macello.', 'L\'inquisitore ha la carta.', 'Le margherite: non guardarle.'] },
    c4: { id: 'c4', fronte: 2, tipo: 'RECUPERO', titolo: 'LA CELLA PROFONDA', paga: 7000, potere: 'blink', boss: true,
      bersaglio: 'LA MADRE DEL CORO', brief: ['Là sotto c\'è un soldato nostro.', 'Si chiama Sette.', 'Riportalo. O quello che resta.'] },
    s2: { id: 's2', fronte: 2, tipo: 'ARENA', titolo: 'LA PROCESSIONE', paga: 4000, opz: true,
      bersaglio: 'CINQUE ONDATE', brief: ['La processione passa di qui.', 'Cinque ondate.', 'Resta in piedi.'] },

    c5: { id: 'c5', fronte: 3, tipo: 'SABOTAGGIO', titolo: "L'ABBORDAGGIO", paga: 8000,
      bersaglio: 'TRE RIPETITORI', brief: ['Sei a bordo di un incrociatore.', 'Tre ripetitori tengono gli scudi.', 'Spegnili.'] },
    c6: { id: 'c6', fronte: 3, tipo: 'ASSASSINIO', titolo: 'IL PONTE DI COMANDO', paga: 11000, potere: 'dance', boss: true,
      bersaglio: 'IL CELEBRANTE', brief: ['La flotta ha un ammiraglio.', 'Celebra la messa sul ponte.', 'Interrompila.'] },
    s3: { id: 's3', fronte: 3, tipo: 'FUGA', titolo: 'LA SCATOLA NERA', paga: 6000, opz: true,
      bersaglio: 'LA SCATOLA NERA', brief: ['Un relitto. Dentro, la scatola nera.', 'Prendila e la nave si sveglia.', 'Hai novanta secondi.'] },

    c7: { id: 'c7', fronte: 4, tipo: 'DIFESA', titolo: 'LA NAVATA DI VETRO', paga: 12000, potere: 'occhio',
      bersaglio: 'LA CAMPANA', brief: ['Una campana nostra, in casa loro.', 'Deve suonare fino in fondo.', 'Proteggila.'] },
    c8: { id: 'c8', fronte: 4, tipo: 'BOSS', titolo: 'IL SANTUARIO', paga: 16000, potere: 'super', boss: true,
      bersaglio: 'IL SERAFINO', brief: ['Il Serafino è legato a quattro sigilli.', 'Spezzali.', 'Poi colpiscilo all\'occhio.'] },
    s4: { id: 's4', fronte: 4, tipo: 'FURTIVA', titolo: 'IL CORO MUTO', paga: 9000, opz: true,
      bersaglio: 'IL SALMO', brief: ['Un coro che non deve cantare.', 'Se ti vedono, canta.', 'Attraversa. Muto.'] },

    c9: { id: 'c9', fronte: 5, tipo: 'CORSA', titolo: 'IL CORRIDOIO DEGLI OCCHI', paga: 15000,
      bersaglio: 'LA SOGLIA', brief: ['Il pavimento qui è un favore.', 'Sta per finire.', 'Corri.'] },
    c10: { id: 'c10', fronte: 5, tipo: 'ULTIMO', titolo: "L'OCCHIO", paga: 0, boss: true,
      bersaglio: "L'ARCANGELO DELL'OCCHIO", brief: ['L\'ultima guardia.', 'Dietro c\'è la soglia.', 'Poi tocca a White.'] },
  };
  var ORDINE = ['c1', 'c2', 's1', 'c3', 'c4', 's2', 'c5', 'c6', 's3', 'c7', 'c8', 's4', 'c9', 'c10'];
  var PRINCIPALI = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9', 'c10'];

  // un contratto e aperto se il precedente principale e chiuso
  function aperto(id, fatti) {
    var K = CONTRATTI[id];
    if (K.opz) {
      // i secondari si aprono col primo principale del loro fronte
      var primo = PRINCIPALI.filter(function (q) { return CONTRATTI[q].fronte === K.fronte; })[0];
      return !!fatti[primo];
    }
    var i = PRINCIPALI.indexOf(id);
    return i === 0 || !!fatti[PRINCIPALI[i - 1]];
  }
  function fronteAttuale(fatti) {
    var f = 1;
    PRINCIPALI.forEach(function (id) { if (aperto(id, fatti)) f = Math.max(f, CONTRATTI[id].fronte); });
    return f;
  }

  // ------------------------------------------------------------ scene
  // [chi, testo, effetto?]   effetti: static, glitch, taglia (l'Occhio finisce la frase)
  var SCENE = {
    // ---- la nave
    benvenuto: [
      ['nave', 'Contratto attivo. Soldato: NOVE.'],
      ['direttore', 'La Edward Industries è in guerra con la flotta di Dio.'],
      ['direttore', 'Tu sei pagato a missione. Scegli dal terminale.'],
    ],
    fronte2: [
      ['direttore', 'Il confine è nostro. Si scende nel culto.'],
      ['fanciullo', 'domani qualcuno ucciderà Dio.', 'glitch'],
      ['direttore', 'Interferenze. Ignorale.'],
    ],
    fronte3: [
      ['edward', 'Nove. Sono Edward White.'],
      ['edward', 'Ora la flotta. Fammi spazio in cielo.'],
    ],
    fronte4: [
      ['direttore', 'Il commesso è morto. Non ne parliamo.'],
      ['occhio', 'ne parlerete. dopo.', 'glitch'],
      ['direttore', 'I cori. Non sono fatti di carne.'],
    ],
    fronte5: [
      ['direttore', 'Ultimo fronte. Oltre il cielo.'],
      ['direttore', 'Nove, prima di salire—', 'taglia'],
      ['occhio', '—ti deve dire che ti hanno venduto. come Sette.', 'glitch'],
      ['edward', 'Va\'. Io arrivo dopo.'],
    ],

    // ---- I. il confine
    c1_inizio: [
      ['direttore', 'Il vescovo è nel cortile. La capsula è a nord.'],
      ['direttore', 'Non farti vedere: se suona l\'allarme, parte.'],
    ],
    c1_fanciullo: [
      ['fanciullo', 'vuoi giocare?', 'static'],
      ['fanciullo', 'domani qualcuno ucciderà Dio. lo so perché lo vedo.', 'glitch'],
    ],
    c1_fatto: [['direttore', 'Il vescovo è a terra. Torna alla navetta.']],
    c1_fuga: [['direttore', 'Corre verso la capsula! Fermalo!']],

    c2_inizio: [
      ['direttore', 'Il cortile è pieno. Spezza la difesa.'],
      ['commesso', 'pss. commesso Lucidus, 131.13. i barili rossi saltano.'],
    ],
    c2_cancello: [['direttore', 'Il cortile è libero. Il deposito si apre.']],
    c2_boss: [
      ['direttore', 'Il Cappellano di Ferro. Quando carica, scansati.'],
      ['direttore', 'Se sbatte contro il muro, è scoperto.'],
    ],
    c2_fatto: [['direttore', 'Giù. Ti diamo lo STOP. Tasto [1].']],

    s1_inizio: [['direttore', 'Ti ha visto. Il molo è a est. Inseguilo.']],
    s1_fatto: [['commesso', 'i nomi che sapeva ce li ho io adesso. zzz.']],

    // ---- II. il culto
    c3_inizio: [
      ['direttore', 'L\'inquisitore gira nel macello. Ha la carta.'],
      ['occhio', 'lo stai già cercando.', 'glitch'],
    ],
    c3_carta: [['direttore', 'La carta. Il cancello è a sud.']],
    c3_fatto: [['direttore', 'Fuori. Navetta.']],

    c4_inizio: [
      ['direttore', 'Sette è nella cella profonda. Scendi.'],
    ],
    c4_sette: [
      ['sette', '...nove? sono quello prima di te.'],
      ['sette', 'la guerra è truccata. Edward paga i due lati.'],
      ['sette', 'prendi questo. [2]: BLINK. e non fidarti di—', 'taglia'],
      ['occhio', '—nessuno. bravo, Sette.', 'glitch'],
    ],
    c4_madre: [['fanciullo', 'la mamma è arrivata. quando canta, ballano.', 'static']],
    c4_fatto: [['direttore', 'Sette delirava. Contratto chiuso.']],

    s2_inizio: [['direttore', 'Arrivano. Cinque ondate. Resta vivo.']],
    s2_fatto: [['direttore', 'Processione finita.']],

    // ---- III. la flotta
    c5_inizio: [
      ['commesso', 'zzz. tre ripetitori. la luce li tiene in piedi.'],
      ['commesso', 'la luce la vendo io. alla Edward. e alla flotta.'],
    ],
    c5_uno: [['commesso', 'uno. senti come cala?']],
    c5_due: [['commesso', 'due. Nove, quando è buio ti dico una cosa.']],
    c5_tre: [
      ['commesso', 'buio. Edward finanzia la flotta. per avere un nemico.'],
      ['commesso', 'chi ha acceso? no. no—', 'taglia'],
      ['occhio', '—ha detto abbastanza.', 'static'],
    ],
    c5_fatto: [['direttore', 'Ignora il commesso. Navetta.']],

    c6_inizio: [['direttore', 'Il ponte è in alto. Il Celebrante dice messa.']],
    c6_boss: [
      ['edward', 'Interrompilo, Nove.'],
      ['occhio', 'anche lui lavora per White. lo sapevi?', 'glitch'],
    ],
    c6_fatto: [['edward', 'Bene. DANZA MACABRA: tasto [3].']],

    s3_inizio: [['direttore', 'Prendi la scatola e corri. Novanta secondi.']],
    s3_presa: [['occhio', 'dentro ci sono le tue urla. non ancora registrate.', 'glitch']],
    s3_fatto: [['direttore', 'La scatola è nostra. Non aprirla.']],

    // ---- IV. i cori
    c7_inizio: [
      ['direttore', 'La campana suona per settantacinque secondi.'],
      ['direttore', 'Copre il loro canto. Non lasciarla cadere.'],
    ],
    c7_fatto: [
      ['occhio', 'ora vedi come vedo io. ti piace?', 'glitch'],
      ['direttore', 'TERZO OCCHIO: tasto [4]. Ti nascondi alla vista.'],
    ],
    c8_inizio: [['direttore', 'Il santuario. Quattro sigilli.']],
    c8_boss: [
      ['direttore', 'Spezza i sigilli. Le onde: salta con lo scatto.'],
      ['occhio', 'scatterai a sinistra. no, a destra.', 'glitch'],
    ],
    c8_fatto: [['direttore', 'SOVRACCARICO: tasto [5].']],
    s4_inizio: [['direttore', 'Se il coro ti vede, canta. Non deve vederti.']],
    s4_fatto: [['fanciullo', 'non hanno cantato. bravo.', 'static']],

    // ---- V. oltre
    c9_inizio: [['occhio', 'il pavimento era un favore. lo ritiro.', 'glitch']],
    c9_fatto: [['occhio', 'sei arrivato. non ti ho fermato. pensaci.', 'static']],
    c10_inizio: [['occhio', 'sei l\'ultima cosa tra me e lui.', 'glitch']],
    c10_boss: [['occhio', 'allora guardami.', 'glitch']],
  };

  // il finale: Edward sale da solo. Ci si ferma sulla soglia.
  var FINALE = [
    ['occhio', '...hai spento l\'ultimo che guardava indietro.', 'static'],
    ['edward', 'Grazie, Nove. Da qui salgo da solo.'],
    ['fanciullo', 'domani è adesso.', 'glitch'],
  ];

  // i pensieri dell'Occhio, fronte per fronte
  var PENSIERI = [
    [],
    ['i preti scappano sempre verso l\'alto.', 'ti vedo.'],
    ['stai per girare.', 'hai paura del buio, Nove?', 'conti i passi. lo so.'],
    ['so cosa farai fra tre secondi.', 'non hai mai chiesto chi paga.', 'Sette ti somigliava.'],
    ['scatterai a sinistra.', 'ogni coro che spegni, ti vedo meglio.', 'non pensare. lo sento.'],
    ['smetti di pensare.', 'ti sono già dentro.', 'ecco. stai per attaccare.'],
  ];

  // quando chiami tu dal campo
  function consiglio(chi, s) {
    var f = s.fronte || 1;
    if (chi === 'direttore') {
      if (f >= 5 && Math.random() < 0.5) return [['direttore', 'Nove, l\'obiettivo è—', 'taglia'], ['occhio', '—me. lo è sempre stato.', 'glitch']];
      if (s.allarme) return [['direttore', 'Ti hanno visto. Rompi la vista e nasconditi.']];
      var r = [['direttore', (s.obiettivo || 'Avanti') + '.']];
      if (f >= 3 && Math.random() < 0.35) r.push(['occhio', 'sapevo che avresti chiamato.', 'glitch']);
      else r.push(['direttore', s.razioni > 0 ? 'Razioni: ' + s.razioni + '. [H] per mangiare.' : 'Sei senza razioni.']);
      return r;
    }
    if (chi === 'commesso') {
      if (s.commessoMorto) return [['commesso', '...', 'static']];
      return [['commesso', ['i barili rossi saltano. anche i ripetitori.', 'chi dorme si esegue con [SPAZIO]. senza rumore.', 'le telecamere: sparagli e smettono.'][Math.floor(Math.random() * 3)]]];
    }
    if (chi === 'occhio') return [['occhio', ['non serve chiamarmi.', 'hai pensato di rispondermi. l\'ho letto prima.', 'più sali, più ti leggo.'][Math.floor(Math.random() * 3)], 'glitch']];
    if (chi === 'fanciullo') return [['fanciullo', ['vuoi giocare?', 'conta fino a dieci.', 'il coniglio ha fame.'][Math.floor(Math.random() * 3)], 'glitch']];
    if (chi === 'sette') return [['sette', '...', 'static']];
    return [['nave', 'Nessuna risposta.']];
  }

  GK.storia = {
    CONTATTI: CONTATTI, FRONTI: FRONTI, CONTRATTI: CONTRATTI, ORDINE: ORDINE, PRINCIPALI: PRINCIPALI,
    SCENE: SCENE, FINALE: FINALE, PENSIERI: PENSIERI,
    aperto: aperto, fronteAttuale: fronteAttuale, consiglio: consiglio,
  };
}(window.GK));
