/* =========================================================
   LE BESTIE — chi si puo' colpire nelle stanze del museo.
   Ogni animale (e ogni persona ferma) si segna qui quando nasce:
     bestia(gruppo, { r: raggio, y: altezza del centro, vita, sangue })
   Chi e' lungo o alto aggiunge parti: [{ x, y, z, r, alto }], misurate
   dall'origine del gruppo: piu' bersagli, una vita sola.
   ovunque.js guarda questa lista: colpiti, scoppiano; dopo un po'
   ne arriva un altro uguale, nello stesso posto.
   ========================================================= */
export const BESTIE = [];
export function bestia(g, o = {}) { const b = { g, r: .12, y: .08, vita: 1, sangue: 'ROSSO', nome: 'bestia', ...o, danno: 0, morta: 0 }; g.userData.bestia = b; BESTIE.push(b); return b; }
