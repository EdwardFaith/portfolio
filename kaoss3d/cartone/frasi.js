/* =========================================================
   QUELLO CHE DICE IL FANCIULLO — adesso gioca a nascondino con te. Conta,
   cerca, bara. Quello che dice dipende da com'e' andata.
   s = { arrivo, record, nuovo, tornato, partite, ora, conigli, come }
     arrivo: stanze fatte · conigli: quanti ne hai salvati in tutto
     come: dove ti ha preso (sotto, sopra, corri, fermo)
   ========================================================= */
const una = L => L[Math.random() * L.length | 0];
const N = n => ['zero', 'una', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci'][n] || String(n);
const PRESO = {
  sotto: ['eri sotto i mobili. ho le braccia lunghe.', 'ti si vedevano i piedi.', 'là sotto ci guardo sempre per primo.'],
  sopra: ['in alto si vede meglio. anche io vedo meglio te.', 'sei salito dove metto i giocattoli.', 'anche io so saltare.'],
  corri: ['correvi. chi corre fa rumore.', 'corri bene. la prossima volta corri di più.', 'ti sei girato a guardarmi. non bisogna girarsi.'],
  fermo: ['eri fermo in mezzo alla stanza. così non c\'è gusto.', 'ti sei fermato a pensare. io no.']
};
export const NUMERI = ['uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci'];
/* quello che grida mentre gioca: poche parole */
export const GRIDA = { arrivo: ['chi c\'è c\'è!', 'arrivo!', 'vengo a prenderti!'], bara: ['...e dieci.', 'ho finito.', 'dieci! dieci! dieci!'], visto: ['ti vedo!', 'eccoti!', 'visto!', 'trovato!'], perso: ['dove sei andato?', 'uffa.', 'eri qui.'], sente: ['chi è?', 'ti ho sentito.', 'hai fatto rumore.'], fruga: ['esci.', 'lo so che sei lì.', 'vieni fuori.'], cade: ['AAAAAH'], ahi: ['ahi.', 'non si fa.'] };

export function creaFrasi() {
  let ultima = ''; const nuova = L => { let f = una(L); for (let i = 0; i < 6 && f === ultima; i++) f = una(L); return ultima = f; };
  return {
    saluto(s) {
      const R = [], notte = s.ora < 6 || s.ora > 22;
      if (!s.partite && !s.record) R.push('ciao, visitatore. sei alto.', 'giochiamo a nascondino. io conto, tu ti nascondi.', 'i conigli bianchi li ho nascosti io. se li porti tutti alla tana, vinci. se ti trovo prima, no.');
      else if (!s.partite) R.push(una(['sei tornato. avevo già cominciato a contare.', 'ti aspettavo. anche loro.']), s.record === 1 ? 'l\'altra volta sei uscito da una stanza sola. l\'ho segnata sul muro.' : `l'altra volta sei arrivato a ${N(s.record)} stanze. le ho segnate sul muro, col gesso.`);
      else if (s.tornato) R.push(una(['sei andato via a metà. i grandi fanno così.', 'ti ho cercato fino a stamattina.']));
      else R.push(nuova(['ho nascosto i conigli in posti nuovi.', 'conto più in fretta, adesso. mi sono esercitato.', 'qualche volta salto dei numeri. non dirlo a nessuno.', 'ho imparato a gattonare senza far rumore.', 'i vasi non sono miei. rompili pure.', 'stanotte ho mangiato poco.', 'i ragni hanno rifatto le tele.', 'quella col pavimento nero l\'ho disegnata io.']));
      if (notte && R.length < 3) R.push(nuova(['è tardi anche da te. si vede dagli occhi.', 'a quest\'ora i conigli si sentono di più.'])); return R;
    },
    preso(s) {
      const R = [nuova(PRESO[s.come] || PRESO.corri)];
      if (s.nuovo && s.arrivo > 1) R.push(una([`${N(s.arrivo)} stanze. nessuno era arrivato così lontano. nemmeno tu.`, `aspetta che lo segno sul muro: ${N(s.arrivo)}.`])); else if (!s.arrivo) R.push(una(['non sei uscito nemmeno dalla camera da letto.', 'era la prima stanza. contavo ancora piano.'])); else if (s.record > s.arrivo) R.push(`${N(s.arrivo)} ${s.arrivo === 1 ? 'stanza' : 'stanze'}. sul muro ce ne sono ${s.record}.`); else if (s.conigli > 5) R.push(`mi hai portato via ${s.conigli} conigli. li rifaccio.`);
      return R;
    },
    domanda(s, ancora) { return !ancora ? s.partite ? 'giochiamo ancora?' : 'vuoi giocare?' : una(['tocca ancora a me contare?', 'giochiamo ancora?', 'dai. l\'ultima.']); },
    si(s) { return !s.partite && !s.record ? 'allora stai fermo. diventi alto un dito.' : una(['dammi la mano. adesso sei di nuovo piccolo.', 'stai fermo. un dito basta.', 'chiudo gli occhi. giuro.']); },
    no() { return una(['allora conto da solo.', 'va bene. resto qui.', 'come vuoi. il coniglio è più contento.']); }, grida: k => una(GRIDA[k])
  };
}
