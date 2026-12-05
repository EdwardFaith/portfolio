// ============================================================
// storia.js — la guerra contro la flotta di Dio.
// PRIMA che Edward White uccida Dio: sei un soldato a contratto
// della Edward Industries. Cinque contratti, cinque fronti: i
// preti scappati per la galassia, il culto, la flotta, i cori
// celesti, e l'Occhio nel cielo che ti legge la mente.
// Testi corti: il codec dice una cosa per volta.
// ============================================================

(function (GK) {
  'use strict';

  var CONTATTI = {
    direttore: { nome: 'IL DIRETTORE', freq: '140.66', ritratto: 'direttore' },
    commesso: { nome: 'IL COMMESSO', freq: '131.13', ritratto: 'commesso' },
    sette: { nome: 'SETTE', freq: '107.07', ritratto: 'sette' },
    fanciullo: { nome: '???', freq: '???.??', ritratto: 'fanciullo' },
    edward: { nome: 'EDWARD WHITE', freq: '140.66', ritratto: 'edward' },
    occhio: { nome: 'L\'OCCHIO', freq: '000.00', ritratto: 'occhio' },
    nove: { nome: 'NOVE', ritratto: 'nove' },
  };

  // i cinque contratti: nome, fronte, compenso, potere che sblocchi
  var CONTRATTI = [
    null,
    { n: 1, titolo: 'I PRETI IN FUGA', fronte: 'fronte dei fuggiaschi', paga: 4000, potere: 'stop', bersaglio: 'IL CAPPELLANO DI FERRO' },
    { n: 2, titolo: 'IL CULTO NASCOSTO', fronte: 'fronte dei fedeli', paga: 7500, potere: 'blink', bersaglio: 'LA MADRE DEL CORO' },
    { n: 3, titolo: 'LA FLOTTA DI DIO', fronte: 'fronte della flotta', paga: 12000, potere: 'dance', bersaglio: 'IL CELEBRANTE DELLA FLOTTA' },
    { n: 4, titolo: 'I CORI CELESTI', fronte: 'fronte del cielo', paga: 20000, potere: 'super', bersaglio: 'IL SERAFINO' },
    { n: 5, titolo: 'L\'OCCHIO', fronte: 'oltre il cielo', paga: 0, potere: null, bersaglio: 'L\'ARCANGELO DELL\'OCCHIO' },
  ];

  var BRIEFING = [
    'Nove. La *Edward Industries* è in guerra con Dio, e tu sei un contratto: paga a missione.',
    'Si comincia dai *preti* scappati per la galassia. Ogni capo caduto ti dà un potere. Poi la guerra sale, e i nemici smettono di somigliare a delle persone.',
    'In cielo c\'è un *Occhio* che legge la mente. Non pensarci: se ci pensi, lo sa.',
    'Entri dal condotto, sotto il piazzale. Frequenza *140.66*. Non fare prigionieri.',
  ];

  // [chi, testo, effetto?]
  var SCENE = {
    // ---------- contratto I: i preti in fuga
    inizio1: [
      ['direttore', 'Sei dentro. Ronde e telecamere: se ti vedono, suona l\'allarme.'],
      ['direttore', 'Stai alle loro spalle. Il cancello del deposito (est) vuole la CARTA 1: è nell\'ufficio a nord.'],
    ],
    fanciullo1: [
      ['fanciullo', 'vuoi giocare?', 'static'],
      ['fanciullo', 'domani qualcuno ucciderà Dio. io lo so, perché lo vedo.', 'glitch'],
      ['direttore', 'Nove? Interferenze di guerra. Prosegui.'],
    ],
    piazzale: [
      ['commesso', 'pss. sono il commesso della Lucidus. chiamami: 131.13. i cavi passano dappertutto, anche in cielo.'],
      ['commesso', 'il muro fra baracche e ufficio è di lamiera. una pala lo apre. la pala sta nelle baracche.'],
    ],
    carta1: [
      ['direttore', 'La CARTA 1. Dentro il deposito c\'è il Cappellano di Ferro: un prete fuso nella corazza.'],
    ],
    arena1: [
      ['direttore', 'È lui. Quando abbassa la testa e carica, scatta di lato.'],
    ],
    boss1: [
      ['direttore', 'Il Cappellano è spento. Contratto uno chiuso: 4000 crediti.'],
      ['direttore', 'Fiala STOP in regalo: premi [1], il tempo si ferma.'],
    ],

    // ---------- contratto II: il culto nascosto
    inizio2: [
      ['direttore', 'Il culto. Le margherite sono i loro bambini: non guardarle quando ballano.'],
      ['commesso', 'la cella profonda vuole la CARTA 2. ce l\'ha l\'inquisitore del macello. da morto si presta.'],
    ],
    celle: [
      ['commesso', 'un colpo alle vetrate e le margherite escono. a volte una distrazione vale un coltello.'],
    ],
    macello: [
      ['direttore', 'Disertori della Edward. Non fermarti a guardarli.'],
      ['occhio', 'lo stai guardando, però.', 'glitch'],
    ],
    carta2: [
      ['direttore', 'La CARTA 2. Il cancello della cella profonda è a sud del macello.'],
    ],
    sette: [
      ['sette', '...nove? sono il soldato che hanno mandato prima di te.'],
      ['sette', 'la guerra è truccata. Edward ha bisogno di una flotta da battere. in cielo c\'è qualcosa che ci legge.'],
      ['sette', 'prendi la fiala BLINK: [2] e sei dall\'altra parte. non fidarti di chi ti chiama sul codec. nemmeno di—', 'glitch'],
    ],
    madre: [
      ['occhio', 'era vecchio. non serviva più.', 'static'],
      ['fanciullo', 'la mamma è arrivata. quando suona la canzone, le margherite ballano.', 'static'],
    ],
    boss2: [
      ['direttore', '...Sette è morto. Delirava. Contratto due chiuso: 7500 crediti.'],
    ],

    // ---------- contratto III: la flotta di Dio
    inizio3: [
      ['commesso', 'zzz! qui la Lucidus dà luce alla flotta. tre ripetitori: spaccali e restano senza scudi.'],
      ['commesso', 'il nord vuole la CARTA 3 (armadietto ovest). il muro dell\'ala est è cartongesso: l\'ho montato io.'],
      ['occhio', 'ala est. cartongesso. lo sapevo già.', 'glitch'],
    ],
    gen: [
      ['commesso', 'uno giù. senti come cala la tensione? che bello, il buio.'],
    ],
    gen2: [
      ['commesso', 'due. zzz. Nove... ti devo dire una cosa. dopo. quando è spento tutto.'],
    ],
    carta3: [
      ['direttore', 'Carta 3. Il ripetitore nord è dietro il cancello della sala di controllo.'],
    ],
    gen3: [
      ['commesso', 'tre! è buio. la luce della flotta la paga la Edward Industries. Edward finanzia entrambi i lati.'],
      ['commesso', '...chi c\'è? chi ha acceso? no. no, NO—', 'static'],
      ['occhio', 'ha detto abbastanza.', 'static'],
    ],
    boss3intro: [
      ['direttore', 'Ignora il commesso: è compromesso. Il Celebrante ha la chiave dell\'ascensore. Prendila, dal suo corpo.'],
    ],
    boss3: [
      ['direttore', 'Contratto tre chiuso: 12000 crediti. Fiala DANZA MACABRA: premi [3]. Scendi: i cori ti aspettano.'],
    ],

    // ---------- contratto IV: i cori celesti
    inizio4: [
      ['direttore', 'I Cori Celesti. Quello che vedi non è fatto di carne. La CARTA 4 ce l\'ha un prete, nella navata nord.'],
      ['occhio', 'non sono rimasti. sono stati lasciati.', 'glitch'],
    ],
    linea: [
      ['commesso', '...zzz... zz...', 'static'],
      ['fanciullo', 'non c\'è più. ma la luce gira ancora nei fili.', 'glitch'],
    ],
    danza: [
      ['fanciullo', 'balla con me. chi ti sta intorno diventa nero e balla. poi cade. [3]', 'glitch'],
    ],
    carta4: [
      ['direttore', 'La CARTA 4. Il santuario è a est, oltre il cancello della navata.'],
      ['occhio', 'stai per entrare. lo so dal modo in cui respiri.', 'glitch'],
    ],
    fornace: [
      ['direttore', 'Il Serafino. Spezza i quattro sigilli, poi colpisci l\'occhio. Quando arriva l\'onda, scatta [SHIFT].'],
      ['occhio', 'scatterai a sinistra. no, a destra.', 'glitch'],
    ],
    boss4: [
      ['direttore', 'Contratto quattro chiuso: 20000 crediti. Fiala SOVRACCARICO: premi [4]. Poi l\'ultima porta: la apre il Signor White.'],
      ['fanciullo', 'non andare. oppure sì. tanto ti guarda lo stesso.', 'static'],
    ],

    // ---------- contratto V: l'Occhio
    inizio5: [
      ['direttore', 'Dove la guerra finisce.'],
    ],
    rivela1: [
      ['occhio', 'ti vedo, Nove. no: ti leggo. stai pensando di tornare indietro.', 'glitch'],
    ],
    rivela2: [
      ['occhio', 'sono sempre stato qui, dietro la flotta e i cori. Dio ha smesso di guardare tanto tempo fa. qualcuno doveva.', 'glitch'],
    ],
    rivela3: [
      ['occhio', 'White ti ha mandato a spegnere i miei preti, la mia flotta, i miei cori. e domani salirà qui, da solo.'],
      ['occhio', 'sei l\'ultima cosa fra me e lui. fermati.', 'glitch'],
    ],
    trono: [
      ['occhio', 'no? peccato. allora ti guarderò morire. è la cosa che mi riesce meglio.'],
    ],
    fine: [
      ['occhio', '...hai spento l\'ultimo che mi guardava indietro. adesso sono solo.', 'static'],
      ['edward', 'Grazie, Nove. Non c\'è più flotta, né cielo che legge. Adesso salgo io: Dio non ha più nessuno che lo difenda.'],
      ['fanciullo', 'eri tu che tenevi aperta la porta. vuoi giocare?', 'glitch'],
    ],
  };

  // l'obiettivo in alto, contratto per contratto
  function obiettivo(s) {
    var f = s.flag;
    switch (s.settore) {
      case 1:
        if (f.boss1) return 'prendi l\'ascensore del deposito';
        if (f.cancello1) return 'abbatti il Cappellano di Ferro';
        if (s.carte[1]) return 'apri il cancello del deposito (est del piazzale)';
        return 'trova la CARTA 1 nell\'ufficio del capoturno (nord)';
      case 2:
        if (f.boss2) return 'prendi l\'ascensore della cella profonda';
        if (f.sette) return 'sopravvivi alla Madre del Coro';
        if (s.carte[2]) return 'scendi nella cella profonda: trova Sette';
        return 'prendi la CARTA 2 all\'inquisitore del macello';
      case 3:
        if (f.boss3) return 'prendi l\'ascensore (ala nord)';
        if (f.gen3done) return 'uccidi il Celebrante della flotta';
        return 'spegni i ripetitori della flotta: ' + s.generatori + ' / 3';
      case 4:
        if (f.boss4) return 'prendi l\'ascensore del santuario';
        if (f.fornace) return (s.valvole < 4 ? 'spezza i sigilli: ' + s.valvole + ' / 4' : 'colpisci l\'occhio del Serafino');
        if (s.carte[4]) return 'entra nel santuario (cancello est)';
        return 'prendi la CARTA 4 al prete della navata nord';
      case 5:
        if (f.trono) return 'abbatti l\'Arcangelo dell\'Occhio';
        return 'attraversa il corridoio';
    }
    return '';
  }

  // quando chiami tu: ognuno dice la sua sul momento
  function consiglio(chi, s) {
    var f = s.flag, o = obiettivo(s);
    if (chi === 'direttore') {
      if (s.settore === 5 && f.rivela3) return [['occhio', 'non c\'è nessun Direttore da chiamare, Nove. c\'è solo chi ti legge.']];
      if (s.allarme) return [['direttore', 'Ti hanno visto. Spezza la linea di vista e nasconditi.']];
      if (s.settore >= 3 && Math.random() < 0.3) return [['direttore', 'Obiettivo: ' + o + '.'], ['occhio', 'sapevo che avresti chiamato.', 'glitch']];
      return [['direttore', 'Obiettivo: ' + o + '.'], ['direttore', s.razioni > 0 ? 'Hai ' + s.razioni + ' razioni. [H] per mangiare.' : 'Sei senza razioni.']];
    }
    if (chi === 'commesso') {
      if (f.gen3done) return [['commesso', '...', 'static']];
      if (s.settore === 1) return [['commesso', 'passa quando le telecamere guardano altrove. e se le spari, smettono di guardare.']];
      if (s.settore === 2) return [['commesso', 'chi dorme si esegue con [SPAZIO], senza rumore. le porte si aprono a calci.']];
      return [['commesso', 'i ripetitori esplodono: stai lontano. i barili rossi fanno lo stesso.']];
    }
    if (chi === 'sette') return [['sette', '...', 'static']];
    if (chi === 'occhio') return [['occhio', ['non devi chiamarmi. sono già qui.', 'hai pensato di rispondermi. l\'ho letto prima.', 'più sali, più ti leggo.'][Math.floor(Math.random() * 3)], 'glitch']];
    if (chi === 'fanciullo') return [['fanciullo', ['vuoi giocare?', 'conta fino a dieci. io mi nascondo.', 'il coniglio ha fame.'][Math.floor(Math.random() * 3)], 'glitch']];
    return [];
  }

  // i pensieri dell'Occhio: piu' sali, piu' parla (main.js li usa durante la missione)
  var PENSIERI = [
    [],
    ['i preti scappano sempre verso l\'alto.'],
    ['stai per girare a destra.', 'hai paura della luce, Nove?'],
    ['ho letto cosa farai fra tre secondi.', 'non hai mai chiesto chi ti paga.'],
    ['hai pensato a Sette. non farlo.', 'scatterai a sinistra. no, a destra.', 'ogni coro che spegni, ti vedo di più.'],
    ['smetti di pensare.', 'ti sto già dentro.', 'ecco: stai per attaccare.'],
  ];

  GK.storia = { CONTATTI: CONTATTI, CONTRATTI: CONTRATTI, BRIEFING: BRIEFING, SCENE: SCENE, PENSIERI: PENSIERI, obiettivo: obiettivo, consiglio: consiglio };
}(window.GK));
