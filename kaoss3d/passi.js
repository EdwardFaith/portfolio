/* =========================================================
   I PASSI — uno solo per tutto il sito 3D.
   Prima ogni gioco se li faceva da se' con uno sbuffo di rumore, uguale
   a ogni passo: a correre sembrava una mitraglia. Adesso:
     · un passo vero ha due colpi: il tallone e poi la pianta; di corsa
       quasi si toccano;
     · ogni pavimento e' fatto di cose che risuonano (le assi, la lastra,
       la griglia) piu' quello che ci sta sopra (polvere, ghiaia, acqua);
     · di ognuno se ne preparano sette, tutti diversi, e non esce mai due
       volte di fila lo stesso: piede sinistro e destro stanno ai lati;
     · la falcata si allunga con la velocita': due passi e mezzo al
       secondo di corsa, non sette;
     · stanno sotto a tutto il resto. Il volume si regola dal menu
       (opzioni · volume dei passi).
   Niente file: si calcolano una volta, la prima volta che servono.
     const P = creaPassi(ctx.listener, () => volume)
     P.batti('legno', { corre, vol, lato })   P.atterra('legno', forza)
     falcata(v)   quanti metri fra un passo e l'altro, a v metri al secondo
   ========================================================= */
const { sin, cos, exp, PI, random, max, min, abs, sqrt, pow } = Math;

/* corpo: [frequenza, quanto suona, quanto forte] · colpo: il rumore del contatto [taglio basso, taglio alto, durata, forza]
   grani: le cose piccole sotto la suola [quanti, da Hz, a Hz, sparsi per, forza] · tonfo: il peso [Hz, forza] · struscio: la suola che scivola
   secco: quanto e' distante il secondo colpo dal primo, in forza */
export const SUPERFICI = {
  legno: { corpo: [[104, .060, .34], [187, .050, .44], [276, .038, .36], [431, .026, .24], [688, .016, .13]], colpo: [170, 1500, .013, .34], grani: [3, 900, 2600, .05, .03], tonfo: [72, .46], struscio: .035, pianta: .62, cigola: .10 },
  marmo: { corpo: [[148, .034, .34], [382, .022, .26], [905, .016, .20], [1630, .011, .10]], colpo: [260, 3200, .008, .40], grani: [2, 1800, 3800, .03, .02], tonfo: [84, .34], struscio: .05, pianta: .50, sala: .22 },
  piastrelle: { corpo: [[196, .024, .30], [508, .016, .26], [1180, .011, .14]], colpo: [300, 2700, .007, .40], grani: [4, 1600, 3600, .05, .025], tonfo: [88, .32], struscio: .055, pianta: .55, sala: .12 },
  metallo: { corpo: [[131, .13, .34], [218, .16, .26], [347, .12, .20], [521, .09, .13], [884, .06, .07], [1320, .04, .035]], colpo: [160, 1700, .010, .26], grani: [2, 1200, 2600, .04, .02], tonfo: [70, .36], struscio: .025, pianta: .60 },
  asfalto: { corpo: [[120, .022, .26], [290, .014, .16]], colpo: [110, 1500, .017, .44], grani: [13, 1700, 4300, .085, .055], tonfo: [76, .42], struscio: .075, pianta: .66 },
  pietra: { corpo: [[136, .026, .30], [330, .018, .24], [735, .011, .13]], colpo: [170, 2100, .011, .40], grani: [7, 1500, 3900, .07, .035], tonfo: [80, .38], struscio: .06, pianta: .58, sala: .08 },
  bagnato: { corpo: [[128, .024, .26], [310, .015, .16]], colpo: [130, 1600, .014, .34], grani: [5, 1400, 3200, .06, .02], tonfo: [76, .36], struscio: .06, pianta: .60, acqua: .30 },
  acqua: { corpo: [[118, .030, .20], [210, .020, .12]], colpo: [150, 900, .024, .34], grani: [0, 0, 0, 0, 0], tonfo: [66, .34], struscio: 0, pianta: .72, acqua: 1 },
  terra: { corpo: [[112, .024, .22], [205, .016, .12]], colpo: [150, 900, .026, .42], grani: [26, 600, 2500, .12, .085], tonfo: [64, .46], struscio: .05, pianta: .74 },
  moquette: { corpo: [[96, .028, .18], [168, .020, .12]], colpo: [150, 620, .030, .46], grani: [6, 900, 1900, .07, .012], tonfo: [62, .50], struscio: .05, pianta: .80 },
  carne: { corpo: [[92, .045, .26], [148, .040, .24], [233, .028, .14]], colpo: [130, 760, .034, .40], grani: [9, 500, 1500, .11, .05], tonfo: [54, .52], struscio: .03, pianta: .84, acqua: .22 },
  denti: { corpo: [[640, .020, .10], [1420, .014, .12], [2260, .010, .07]], colpo: [280, 2300, .009, .24], grani: [9, 1500, 3400, .08, .06], tonfo: [82, .34], struscio: .02, pianta: .66 },
  scalzo: { corpo: [[118, .040, .40], [206, .028, .22]], colpo: [90, 760, .016, .34], grani: [2, 700, 1500, .04, .015], tonfo: [92, .30], struscio: .03, pianta: .70 }
};

const dado = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/* un filtro a due poli su un pezzo di suono, sul posto */
function filtra(d, SR, tipo, f, q = .707) {
  const w = 2 * PI * min(f, SR * .45) / SR, a = sin(w) / (2 * q), c = cos(w), k = 1 + a; let b0, b1, b2; const a1 = -2 * c / k, a2 = (1 - a) / k;
  if (tipo === 'basso') { b0 = (1 - c) / 2 / k; b1 = (1 - c) / k; b2 = b0; } else if (tipo === 'alto') { b0 = (1 + c) / 2 / k; b1 = -(1 + c) / k; b2 = b0; } else { b0 = a / k; b1 = 0; b2 = -b0; }
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < d.length; i++) { const x = d[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; d[i] = y; } return d;
}
/* un passo intero, fatto di numeri: lo sa fare anche node (tools/prova-passi.mjs) */
export function calcola(SR, nome, seme, corre = false) {
  const S = SUPERFICI[nome] || SUPERFICI.legno, r = dado(seme * 7919 + 13), N = SR * (S.acqua ? .46 : S.corpo[0][1] > .1 ? .60 : .40) | 0, out = new Float32Array(N), va = (x, k) => x * (1 - k + 2 * k * r());
  const batti = (t0, forza, morbido) => {
    const i0 = t0 * SR | 0;
    // il peso: un tonfo breve, che scende
    { const f = va(S.tonfo[0], .07), n = min(N - i0, SR * .11 | 0); let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR; ph += 2 * PI * f * (1 + .55 * exp(-t * 46)) / SR; out[i0 + i] += sin(ph) * exp(-t * 34) * (1 - exp(-t * (morbido ? 260 : 520))) * S.tonfo[1] * .58 * forza; } }
    // quello che risuona sotto
    for (const [f, d, v] of S.corpo) { const F = va(f, .045), D = va(d, .2), A = va(v, .28) * forza, n = min(N - i0, D * 7 * SR | 0), p = r() * 6; for (let i = 0; i < n; i++) { const t = i / SR; out[i0 + i] += sin(2 * PI * F * t + p) * exp(-t / D) * (1 - exp(-t * 900)) * A; } }
    // la suola che tocca
    { const [lo, hi, d, v] = S.colpo, D = va(d, .2), n = min(N - i0, D * 9 * SR | 0), b = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; b[i] = (r() * 2 - 1) * exp(-t / D) * (1 - exp(-t * (morbido ? 420 : 1500))); } filtra(b, SR, 'alto', lo); filtra(b, SR, 'basso', va(hi, .14)); filtra(b, SR, 'basso', hi * 1.5); for (let i = 0; i < n; i++) out[i0 + i] += b[i] * v * forza * 5.2; }
  };
  const giunta = corre ? va(.034, .25) : va(.098, .16); batti(.004, 1, false); batti(.004 + giunta, S.pianta * (corre ? 1.1 : .92), true);
  // la polvere, i sassolini, le briciole
  { const [q, fa, fb, per, v] = S.grani; for (let k = 0; k < q; k++) { const t0 = .008 + pow(r(), 1.5) * per + (r() < .5 ? giunta : 0), f = fa * pow(fb / fa, r()), d = .0022 + r() * .005, A = v * pow(r(), 1.6) * 1.8, i0 = t0 * SR | 0, n = min(N - i0, d * 7 * SR | 0), p = r() * 6; for (let i = 0; i < n; i++) { const t = i / SR; out[i0 + i] += sin(2 * PI * f * t + p + r() * .5) * exp(-t / d) * A; } } }
  // la suola che scivola via
  if (S.struscio) { const i0 = (.02 + giunta) * SR | 0, D = corre ? .05 : .085, n = min(N - i0, D * SR | 0), b = new Float32Array(n); for (let i = 0; i < n; i++) b[i] = (r() * 2 - 1) * pow(sin(PI * i / n), 1.4); filtra(b, SR, 'banda', va(1750, .2), .8); filtra(b, SR, 'basso', 3400); for (let i = 0; i < n; i++) out[i0 + i] += b[i] * S.struscio * 1.5; }
  // l'acqua: lo schizzo, e le bolle che salgono di tono
  if (S.acqua) { const n = min(N, SR * .26 | 0), b = new Float32Array(n), i0 = .012 * SR | 0; for (let i = 0; i < n - i0; i++) { const t = i / SR; b[i + i0] = (r() * 2 - 1) * (1 - exp(-t * 130)) * exp(-t * 19); } filtra(b, SR, 'banda', va(980, .15), .6); filtra(b, SR, 'basso', 2600); for (let i = 0; i < n; i++) out[i] += b[i] * .55 * S.acqua; const q = 3 + r() * 7 * S.acqua | 0; for (let k = 0; k < q; k++) { const t0 = .03 + r() * .20, f = 420 + r() * 780, d = .012 + r() * .022, j = t0 * SR | 0, m = min(N - j, d * 5 * SR | 0), A = .13 * S.acqua * (.3 + r()); let ph = 0; for (let i = 0; i < m; i++) { const t = i / SR; ph += 2 * PI * f * (1 + t * 9) / SR; out[j + i] += sin(ph) * exp(-t / d) * (1 - exp(-t * 700)) * A; } } }
  // un'asse vecchia, ogni tanto
  if (S.cigola && r() < S.cigola) { const i0 = .05 * SR | 0, n = min(N - i0, .20 * SR | 0), f = 260 + r() * 160; let ph = 0; for (let i = 0; i < n; i++) { const u = i / n; ph += (f * (1 + .25 * u) + 9 * sin(i * .013)) / SR; const s = ph % 1; out[i0 + i] += (s < .12 ? s / .12 : (1 - s) / .88) * .035 * pow(sin(PI * u), 2); } }
  // la stanza dura rimanda qualcosa
  if (S.sala) for (const [t, v] of [[.017, .5], [.029, .38], [.043, .26]]) { const k = t * SR | 0; for (let i = N - 1; i >= k; i--) out[i] += out[i - k] * v * S.sala; }
  // niente punte: via i sibili, via il continuo, e tutti alla stessa forza (quella che si sente, non il picco)
  filtra(out, SR, 'alto', 58); filtra(out, SR, 'basso', 4600); let e = 0; const w = min(N, .16 * SR | 0), o = filtra(out.slice(0, w), SR, 'alto', 260); for (let i = 0; i < w; i++) e += o[i] * o[i]; let k = .034 / max(1e-5, sqrt(e / w)), p = 0; for (let i = 0; i < N; i++) p = max(p, abs(out[i])); k = min(k, .62 / max(p, 1e-5)); for (let i = 0; i < N; i++) out[i] *= k * min(1, (N - i) / (SR * .03)); return out;
}

export const falcata = v => .46 + .40 * max(0, min(v, 9));   // 1,4 m/s: un metro · 5 m/s: due e mezzo

export function creaPassi(listener, volume = () => 1) {
  const AC = listener.context, pronti = new Map(); let bus = null, lato = 1; const ultimo = { tu: -1, altri: -1 };
  const prendi = (nome, corre) => { const k = nome + (corre ? '+' : ''); let L = pronti.get(k); if (!L) { L = { b: [], ult: -1 }; pronti.set(k, L); } if (L.b.length < 7) { const d = calcola(AC.sampleRate, nome, L.b.length + 1 + (corre ? 50 : 0), corre), b = AC.createBuffer(1, d.length, AC.sampleRate); b.copyToChannel(d, 0); L.b.push(b); return b; } let i; do i = random() * L.b.length | 0; while (i === L.ult); L.ult = i; return L.b[i]; };
  const suona = (b, v, rate, pan, taglio) => { if (!bus) { bus = AC.createGain(); bus.connect(listener.getInput()); } bus.gain.value = max(0, min(2, volume())); const s = AC.createBufferSource(), g = AC.createGain(), f = AC.createBiquadFilter(); s.buffer = b; s.playbackRate.value = rate; f.type = 'lowpass'; f.frequency.value = taglio; g.gain.value = v; s.connect(f); f.connect(g); if (AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(bus); } else g.connect(bus); s.start(); };
  return {
    falcata,
    /* vol: 1 i tuoi; altri: i passi di chi ti sta intorno (non zittiscono i tuoi). peso: >1 piu' grave (chi e' grosso) */
    batti(nome, { corre = false, vol = 1, peso = 1, pan = null, altri = false } = {}) {
      const chi = altri ? 'altri' : 'tu'; if (nome === 'muto' || vol < .03 || AC.state !== 'running' || AC.currentTime - ultimo[chi] < (altri ? .10 : .07)) return; ultimo[chi] = AC.currentTime; lato = -lato; const v = .80 + random() * .25;
      try { suona(prendi(nome, corre), .075 * vol * v * (corre ? 1.12 : .92), (.95 + random() * .10) / peso, pan === null ? lato * .11 : pan, corre ? 4600 : 3500); } catch (e) { }
    },
    /* cadere: i due piedi insieme, piu' grave */
    atterra(nome, forza = 1) { if (nome === 'muto' || AC.state !== 'running') return; try { suona(prendi(nome, true), .13 * (.45 + .55 * forza), .80, -.1, 2400); suona(prendi(nome, true), .10 * (.45 + .55 * forza), .74, .1, 2000); } catch (e) { } }
  };
}
