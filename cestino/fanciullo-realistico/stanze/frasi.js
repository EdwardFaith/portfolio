/* =========================================================
   QUELLO CHE DICE IL FANCIULLO — sempre legato a quello che e' successo:
   se e' la prima volta, che ora e', quante stanze hai fatto, chi ti ha
   preso, che cosa hai in mano, quante volte gli hai sparato.
   s = { arrivo, record, nuovo, chi, ucciso, tornato, partite, arma,
         vita, ora, tolti (i ragni non ci sono) }
   ========================================================= */
/* chi ha paura dei ragni (F.senza) non li deve nemmeno sentire nominare */
const F = { senza: false }, RAGNI = /ragn|le tele|otto zampe|zampe di dietro/;
const una = L => { const B = F.senza ? L.filter(f => !RAGNI.test(f)) : L; return (B.length ? B : ['...'])[Math.random() * (B.length || 1) | 0]; };
const N = n => ['zero', 'una', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci'][n] || String(n);

const PRESO = {
  ragno: ['il ragno ti è salito addosso. loro guardano sempre le caviglie.', 'si è alzato sulle zampe di dietro. quello era il momento di spostarti.'],
  muro: ['guardavi per terra. lui stava sul muro.', 'dai muri scendono quelli che hanno pazienza.'],
  blatta: ['uno scarafaggio. è colpa delle briciole.', 'lo scarafaggio morde e scappa. come gli amici.'],
  pulce: ['una pulce. non lo dico a nessuno.'],
  mosca: ['una mosca. quando smette di ronzare è già tardi.', 'la mosca si ferma in aria, poi cade su di te. l\'hai sentita anche tu.'],
  centopiedi: ['il centopiedi ha cento piedi e nessuna fretta.', 'ti sei fermato. lui non si ferma mai.'],
  ratto: ['i ratti. uno ti guarda e l\'altro ti morde.', 'ti hanno assaggiato. dicono che sai di sapone.', 'non erano arrabbiati. avevano fame.'],
  ombra: ['ti ho trovato.', 'avevo fame. non guardarmi così.', 'corri bene. la prossima volta corri di più.', 'non ero io. era quello che faccio la notte.'],
  gatto: ['il gatto ti ha riportato qui in bocca. crede che sei un regalo.', 'il gatto non ti odia. gli piace come corri.', 'prima della zampa c\'è l\'ombra della zampa. la prossima volta guardala.']
};
/* la battutina quando muori: a chi ha detto si' (i ragni c'erano) e a chi ha detto no (li aveva tolti: qui non si nominano) */
const BURLA = {
  si: ['avevi detto che avevi paura. per questo te li ho lasciati.', 'era uno scherzo. il mio preferito.', 'loro ti hanno trovato simpatico. gliel\'ho detto io che avevi paura.', 'la prossima volta prova a dirmi di no.'],
  no: ['e te li avevo pure tolti.', 'avevi detto che non avevi paura. infatti non c\'erano. e sei morto lo stesso.', 'senza di loro era più facile. pensa.', 'non avevi paura di niente, dicevi.']
};
const SPARI = ['non mi sembra il caso.', 'è passato dall\'altra parte. là c\'è il mare.', 'non ho niente dentro. hai bucato il muro.', 'il coniglio si è spaventato. io no.', 'le ombre non hanno un davanti. dove miri?', 'ti ho detto che non mi sembra il caso.', 'risparmia i colpi. là dentro sono contati.', 'se cado io, chi ti fa tornare grande?', 'anche la mamma ci ha provato. con la luce.', 'ancora? sei piccolo anche da grande.', 'ho contato. sono tutti nel muro dietro di me.', 'non mi sembra il caso. non mi sembrava il caso nemmeno ieri.'];
const CON = {
  fucile: 'così forte, per una cosa così vuota. non mi sembra il caso.', katana: 'hai tagliato il buio. adesso ce n\'è due pezzi.', piccone: 'scavi? sotto di me c\'è solo pavimento.', mazza: 'hai rotto un\'asse. domani ci cade qualcuno.',
  lanciagranate: 'i ragni di là si sono svegliati tutti. bravo.', lanciafiamme: 'ho freddo lo stesso.', occhio: 'quello lì non guarda me. guarda te.', balestra: 'la freccia è nel mare. non mi sembra il caso.', mitra: 'trenta. li ho contati. non mi sembra il caso.', carabina: 'mi prendi la mira da qui? sono a due passi.', revolver: 'fa un rumore da grandi. non mi sembra il caso.'
};

export function creaFrasi() {
  let colpi = 0, ultima = '', burle = 0;
  const nuova = L => { let f = una(L); for (let i = 0; i < 6 && f === ultima; i++) f = una(L); return ultima = f; };
  return {
    /* ti avvicini: due o tre frasi, poi la domanda */
    saluto(s) {
      const R = [], notte = s.ora < 6 || s.ora > 22;
      if (s.partite === 0 && !s.record) { R.push('ciao, visitatore. sei alto.', 'questa è la mia casa. è piccola perché la guardi da fuori.', 'dentro sono sempre le tre di notte. ogni stanza ha un\'uscita sola, e dopo la terza comincio a cercarti.'); }
      else if (s.partite === 0) { R.push(una(['sei tornato. le stanze sono ancora in disordine.', 'ti aspettavo. anche loro.']), s.record === 1 ? 'l\'altra volta sei uscito da una stanza sola. l\'ho segnata sul muro.' : `sei arrivato a ${N(s.record)} stanze. le ho segnate sul muro, col gesso.`); }
      else if (s.tornato) R.push(una(['sei uscito dalla tana da cui eri entrato. i grandi fanno così.', 'hai lasciato la luce accesa di là.']), s.vita < 40 ? 'sei tornato a pezzi. ricucio io.' : 'eri ancora tutto intero. peccato.');
      else R.push(nuova(['i ragni hanno rifatto le tele.', 'i ratti hanno fatto i piccoli. nel tuo cuscino.', 'stanotte ho mangiato poco.', 'ho lasciato le briciole nelle prime stanze. poi le ho finite.', 'ho spostato le uscite. le sposto sempre.', 'alcuni buchi li ho disegnati io. dietro c\'è il muro.', 'di là qualcuno sta ancora girando sul soffitto.']));
      if (s.arma) R.push(nuova(['quella cosa che hai in mano la lasci qui. di là si usa quello che si trova.', 'non puntarla su di me. non mi sembra il caso.'])); else if (notte && R.length < 3) R.push(nuova(['è tardi anche da te. si vede dagli occhi.', 'a quest\'ora il gatto ha fame.']));
      return R;
    },
    /* ti hanno preso */
    preso(s) {
      const R = [nuova(PRESO[s.chi] || ['ti hanno preso. le bugie hanno le gambe corte, tu di più.'])];
      if (s.nuovo && s.arrivo > 1) R.push(una([`${N(s.arrivo)} stanze. nessuno era arrivato così lontano. nemmeno tu.`, `aspetta che lo segno sul muro: ${N(s.arrivo)}.`])); else if (s.arrivo === 1) R.push(una(['non sei uscito nemmeno dalla camera da letto.', 'era la prima stanza. l\'uscita era lì, bastava seguire le briciole.'])); else if (s.record > s.arrivo) R.push(`${N(s.arrivo)} stanze. sul muro ce n'è scritte ${N(s.record)}.`);
      else if (s.ucciso > 25) R.push(`ne hai schiacciati ${s.ucciso}. stanotte si dorme un po' di più.`);
      if (s.tolti != null) { const B = BURLA[s.tolti ? 'no' : 'si']; R.push(B[burle++ % B.length]); } return R;
    },
    domanda(s, ancora) { return !ancora ? s.partite ? 'vuoi giocare ancora?' : 'vuoi entrare a giocare?' : s.chi === 'gatto' ? 'il gatto aspetta. vuoi tornare dentro?' : una(['ti ricucio e rientri?', 'vuoi giocare ancora?', 'la porta è rimasta aperta. torni dentro?']); },
    si(s) { return s.partite === 0 && !s.record ? 'allora stai fermo. diventi alto un dito.' : una(['dammi la mano. adesso sei di nuovo piccolo.', 'stai fermo. un dito basta.', s.chi === 'gatto' ? 'tira il gomitolo. il gatto gli corre dietro.' : 'guarda in alto, appena entri.', s.chi === 'mosca' ? 'quando la mosca smette di ronzare, spostati.' : 'segui le briciole, finché ce ne sono.', 'guarda la fiamma: si piega dove c\'è l\'uscita.', 'fai piano. se spari si svegliano tutti.', 'se senti il carillon, nasconditi sotto qualcosa.', 'gli insetti lì dentro crescono. non so perché.']); },
    /* ha risposto alla domanda sui ragni: lui fa il contrario, e ti prende in giro lo stesso. prima = com'era l'altra volta (null: e' la prima) */
    ragni(togli, prima) {
      return togli ? prima === null ? 'non hai paura? allora non c\'è gusto. li porto via tutti.' : prima ? 'ancora no? che coraggio. restano via.' : 'ah, adesso non hai più paura. allora li porto via.'
        : prima === null ? 'hai paura? che bello. allora li lascio tutti.' : prima ? 'ah, adesso hai paura. allora li rimetto tutti.' : 'ancora sì? sei proprio gentile. restano dove sono.';
    },
    set senza(k) { F.senza = k; }, get senza() { return F.senza; },
    no() { return una(['allora resta. tanto la casa non si spegne.', 'va bene. dico agli altri di aspettare.', 'come vuoi. il coniglio è più contento.']); },
    /* gli hai sparato: non si fa niente */
    sparo(arma) { colpi++; if (colpi === 1) return ultima = SPARI[0]; if (CON[arma] && Math.random() < .35 && ultima !== CON[arma]) return ultima = CON[arma]; const i = (colpi - 1) % SPARI.length; return ultima = SPARI[i]; }
  };
}
