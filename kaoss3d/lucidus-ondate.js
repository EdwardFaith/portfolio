/* =========================================================
   LUCIDUS, ALLA LUNGA — quanto diventa difficile, e come.
   Le prime cinque ondate sono quelle di sempre. Poi la ditta fa sul serio:
     curva(n)     vita, danno, passo, quanti insieme, ogni quanto arrivano
     ordini(n)    gli ordini della ditta: dalla sesta ondata ogni turno ha una
                  regola in piu' (la corrente via, lo sciame, le corazze…);
                  dalla dodicesima due, dalla diciottesima tre
     studia(s)    imparano: se stai sempre sulla vedetta mandano chi si
                  arrampica, se hai troppe torrette chi le spegne
     carezza(k)   i prezzi: ogni volta che ricompri una cosa costa di piu'
   Solo numeri: chi li usa e' gioco2.js. Si cambia qui.
   ========================================================= */
const { min, max, pow, round, floor } = Math;
export const curva = n => {
  const k = max(0, n - 5);   // quanto sei oltre
  return {
    vita: 1 + n * .05 + k * .05 + k * k * .014,          // 5: ×1.25   10: ×2.1   15: ×3.65   20: ×5.9
    testa: 1 + k * .05 + k * k * .004,                     // la lampadina: 10: ×1.35  15: ×1.9   20: ×2.65
    danno: min(3.4, 1 + k * .05 + k * k * .006),          // 10: ×1.4   15: ×2.1   20: ×3.1
    passo: 1 + min(n, 15) * .02 + min(k, 15) * .012,      // 10: +26%   20: +48%
    quanti: round(6 + n * 3 + n * n * .25 + k * k * .30),  // 10: 69   15: 137   20: 234
    insieme: (hi) => floor(min(hi ? 18 : 11, 4 + n * 1.5)),
    nasce: max(.26, 2.4 - n * .15 - k * .02),
    ogni: max(64, 120 - k * 5),                            // l'ondata dopo arriva sempre prima
    elite: n < 3 ? 0 : min(.80, .04 + n * .025 + k * .025), doppia: n < 13 ? 0 : min(.5, (n - 12) * .06),
    capi: n >= 20 ? 3 : n >= 15 ? 2 : 1, capo: 1 + max(0, floor(n / 5) - 1) * .75,
    assedio: 1.4 + n * .45 + k * .35, morso: 7 * (1 + k * .08)
  };
};
export const ORDINI = {
  buio: { nome: 'TOLTA LA CORRENTE', desc: 'i neon sono spenti e la pila dura la metà. nelle basi c\'è luce', dal: 6 },
  sciame: { nome: 'LO SCIAME', desc: 'piccoli, veloci, tantissimi', dal: 6, quanti: 1.6 },
  corazze: { nome: 'TUTE NUOVE', desc: 'quasi tutti corazzati: mira alla lampadina', dal: 7 },
  disturbo: { nome: 'INTERFERENZA', desc: 'robot e torrette senza generatore si spengono a scatti', dal: 7 },
  fretta: { nome: 'STRAORDINARIO', desc: 'corrono. tutti', dal: 8, passo: 1.32 },
  ladri: { nome: 'RITIRO MERCE', desc: 'le lampade per terra durano poco: raccoglile subito', dal: 6 },
  demolitori: { nome: 'DEMOLIZIONE', desc: 'arrivano dai muri, e puntano alle basi', dal: 9 },
  gemelli: { nome: 'DOPPIO TURNO', desc: 'chi si spegne può rialzarsi una volta', dal: 10 }
};
export function ordini(n, r) { if (n < 6 || n % 5 === 0 && n < 15) return []; const q = min(3, 1 + floor((n - 6) / 6)), L = Object.keys(ORDINI).filter(k => ORDINI[k].dal <= n), O = []; while (O.length < q && L.length) O.push(L.splice(r() * L.length | 0, 1)[0]); return O; }
/* s: { torrette, robot, vedetta (secondi passati lassu'), lontano (colpi da lontano) }. Torna quanto pesa in piu' ogni razza */
export function studia(n, s) {
  const P = {}, k = min(1, max(0, n - 5) / 8), su = (t, x) => { P[t] = (P[t] || 1) * (1 + (x - 1) * k); }; let detto = '';
  if (s.torrette >= 3) { su('sabotatore', 3); su('lanciatore', 1.8); su('bruto', 1.7); detto = 'hanno contato le torrette. mandano i sabotatori'; }
  if (s.robot >= 2) { su('sabotatore', 2.5); detto = detto || 'cercano i tuoi robot'; }
  if (s.vedetta > 35) { su('rampicante', 3); su('lanciatore', 2); detto = 'hanno visto che stai in alto. mandano chi si arrampica'; }
  if (s.fermo > 60) { su('kamikaze', 2.2); su('bruto', 1.6); detto = detto || 'stai sempre lì. arrivano dai muri'; }
  return { P, detto };
}
export const carezza = (it, volte) => !it.ripete || !volte ? it.prezzo : round(it.prezzo * (1 + volte * (it.id === 'colpi' || it.id === 'vita' ? .05 : it.prezzo >= 20 ? .16 : .07)));
/* i gradi dei robot: quanti ne devono spegnere */
export const GRADI = [{ da: 0, forza: 1, svelto: 1, vita: 1, col: 0x7dff8a }, { da: 15, forza: 1.4, svelto: .86, vita: 1.4, col: 0x6fd8ff }, { da: 45, forza: 1.95, svelto: .72, vita: 1.9, col: 0xffd24a }];
