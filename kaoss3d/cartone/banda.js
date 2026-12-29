/* =========================================================
   LA BANDA — quattro musicisti in uno sgabuzzino: contrabbasso pizzicato,
   vibrafono, spazzole, una tromba con la sordina. Tutto sintetizzato.
   La musica guarda quello che succede, come nei cartoni:
     · a ogni tuo passo il contrabbasso fa una nota, piano (se corri, corre)
     · quando lui conta si ferma tutto: solo il legnetto
     · quando ti vede parte la caccia
   Suona nel canale del sito (ctx.listener): volume e muto sono quelli.
   ========================================================= */
const { random, pow, floor, max, min, sin, PI } = Math;
const nota = n => 440 * pow(2, (n - 69) / 12);
const PASSI = [45, 48, 51, 52, 51, 48, 45, 40], CACCIA = [45, 48, 50, 51, 52, 55, 57, 55, 53, 52, 51, 48, 46, 45, 44, 40], VIBRA = [57, 60, 63, 64, 67, 69, 72, 75, 76], GIOSTRA = [69, 72, 76, 75, 72, 69, 68, 72, 75, 74, 71, 68, 69, 64, 60, 57];

export function creaBanda(ctx) {
  let out = null, AC = null, R = null, passo = 0, umore = '', quando = 0, b = 0, forza = 1, ron = null;
  const vivo = () => { try { AC = ctx.listener.context; if (AC.state !== 'running') return false; if (!out) { out = AC.createGain(); out.gain.value = .9; const c = AC.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 4; out.connect(c); c.connect(ctx.listener.getInput()); const n = AC.sampleRate * 1.5 | 0; R = AC.createBuffer(1, n, AC.sampleRate); const d = R.getChannelData(0); for (let i = 0; i < n; i++) d[i] = random() * 2 - 1; } return true; } catch (e) { return false; } };
  const inv = (g, t, a, v, d) => { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  /* una voce: tipo d'onda, da, a, durata, volume, filtro */
  function voce(tp, f0, f1, d, v, { t = 0, a = .004, lp = 0, q = .7, vib = 0, pan = 0 } = {}) { const T = AC.currentTime + t, o = AC.createOscillator(), g = AC.createGain(); o.type = tp; o.frequency.setValueAtTime(max(20, f0), T); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(max(20, f1), T + d); inv(g, T, a, v, d); let n = o; if (vib) { const l = AC.createOscillator(), k = AC.createGain(); l.frequency.value = vib; k.gain.value = f0 * .03; l.connect(k); k.connect(o.frequency); l.start(T); l.stop(T + d + a); } if (lp) { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(lp, T); f.frequency.exponentialRampToValueAtTime(max(80, lp * .35), T + d); f.Q.value = q; n.connect(f); n = f; } n.connect(g); if (pan) { const p = AC.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out); o.start(T); o.stop(T + a + d + .05); }
  function soffio(ft, f0, f1, d, v, { t = 0, a = .003, q = .8 } = {}) { const T = AC.currentTime + t, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = R; s.loop = true; f.type = ft; f.Q.value = q; f.frequency.setValueAtTime(f0, T); f.frequency.exponentialRampToValueAtTime(max(30, f1), T + d); inv(g, T, a, v, d); s.connect(f); f.connect(g); g.connect(out); s.start(T, random()); s.stop(T + a + d + .05); }
  const basso = (n, v = .30, t = 0) => { voce('triangle', nota(n) * 1.012, nota(n), .34, v, { t, lp: 900 }); voce('sine', nota(n), nota(n), .42, v * .7, { t }); soffio('bandpass', 1400, 900, .02, v * .25, { t }); };
  const vibra = (n, v = .07, t = 0) => { voce('sine', nota(n), nota(n), 1.6, v, { t, vib: 5.5 }); voce('sine', nota(n) * 4, nota(n) * 4, .35, v * .25, { t }); };
  const tromba = (n, v = .07, d = .22, t = 0) => voce('sawtooth', nota(n) * .97, nota(n), d, v, { t, lp: 1500, q: 5, a: .02 });
  const spazzola = (v = .05, t = 0) => soffio('highpass', 3800, 6200, .16, v, { t, a: .05 }), legno = (f = 900, v = .12, t = 0) => voce('sine', f, f * .92, .05, v, { t }), charl = (v = .03, t = 0) => soffio('highpass', 8200, 8200, .035, v, { t });

  const SUONI = {
    passo() { basso(PASSI[passo++ % PASSI.length], .075); ctx.passi && ctx.passi.batti('scalzo', { vol: .8 }); }, corri() { basso(CACCIA[passo++ % CACCIA.length], .10); ctx.passi && ctx.passi.batti('scalzo', { vol: .9, corre: true }); },
    salto() { voce('triangle', 170, 520, .20, .16); }, atterra() { voce('sine', 130, 60, .16, .30); soffio('lowpass', 500, 160, .10, .20); }, boing() { voce('triangle', 130, 420, .5, .22, { vib: 19 }); },
    zac() { soffio('bandpass', 1800, 5200, .12, .30); }, colpito() { voce('square', 700, 110, .22, .11, { lp: 2400 }); soffio('bandpass', 2600, 700, .08, .40); vibra(84, .06, .06); vibra(91, .05, .14); vibra(88, .05, .22); }, piatto() { voce('sawtooth', 420, 60, .45, .10, { lp: 1200, q: 6 }); soffio('lowpass', 900, 200, .20, .45); },
    lancia() { voce('triangle', 300, 1400, .20, .10); soffio('bandpass', 900, 3200, .22, .16); }, aggancia() { legno(1700, .22); legno(2300, .14, .05); }, manca() { legno(300, .16); legno(240, .16, .09); }, vola() { voce('sine', 320, 1100, .42, .12, { vib: 9 }); },
    buco() { voce('sine', 260, 90, .25, .30); soffio('lowpass', 700, 120, .20, .35); }, cade() { voce('sine', 1900, 180, 1.5, .15, { vib: 6 }); voce('sine', 70, 40, .5, .5, { t: 1.55 }); soffio('lowpass', 300, 60, .4, .7, { t: 1.55 }); },
    coniglio() { [76, 79, 84].forEach((n, i) => vibra(n, .10, i * .08)); voce('triangle', 1500, 2300, .09, .06, { t: .24 }); }, pss() { soffio('highpass', 5200, 6800, .16, .07, { a: .04 }); soffio('highpass', 5200, 6800, .20, .06, { a: .05, t: .24 }); }, perso() { [72, 68, 63].forEach((n, i) => tromba(n, .08, .2, i * .13)); },
    numero(k = 0) { legno(760 + k * 26, .30); legno(1140 + k * 26, .12, .03); }, arrivo() { [57, 63, 69].forEach(n => tromba(n, .09, .6)); voce('triangle', 220, 330, .5, .16); },
    sospetto() { vibra(63, .09); vibra(64, .08, .10); }, visto() { [69, 75, 78, 81].forEach((n, i) => tromba(n, .10, .55, i * .03)); voce('sawtooth', 110, 55, .7, .16, { lp: 700 }); soffio('highpass', 5000, 9000, .4, .20); }, perduto() { [64, 63, 60, 57].forEach((n, i) => vibra(n, .06, i * .14)); },
    preso() { voce('sawtooth', 210, 48, 1.1, .20, { lp: 1500, q: 7 }); [57, 58, 63, 64].forEach(n => tromba(n, .09, 1.0)); soffio('bandpass', 900, 260, .9, .5); }, mastica() { for (let i = 0; i < 4; i++) { soffio('bandpass', 900 - i * 90, 300, .09, .5, { t: i * .19 }); voce('sine', 120, 70, .08, .3, { t: i * .19 }); } },
    tana() { [57, 60, 64, 69, 72, 76, 81].forEach((n, i) => { tromba(n, .07, .16, i * .075); vibra(n + 12, .05, i * .075); }); [69, 73, 76, 81].forEach(n => tromba(n, .08, .9, .56)); soffio('highpass', 6000, 8000, .9, .16, { t: .56 }); }, titolo() { [45, 52, 57].forEach((n, i) => basso(n, .30, i * .16)); [63, 69, 72, 75].forEach(n => tromba(n, .05, .35, .48)); vibra(81, .06, .62); }, iride() { voce('sine', 900, 120, .55, .12); },
    scivola() { voce('sine', 1500, 300, .38, .16); voce('sine', 90, 50, .2, .5, { t: .38 }); soffio('lowpass', 800, 160, .16, .6, { t: .38 }); }, ruba() { voce('triangle', 2100, 3000, .07, .12); voce('triangle', 2800, 1900, .12, .12, { t: .09 }); }, tela() { soffio('bandpass', 700, 380, .30, .40); voce('triangle', 200, 140, .3, .16, { vib: 14 }); }, zampata() { soffio('bandpass', 700, 2400, .18, .45); voce('triangle', 140, 900, .5, .14, { t: .10, vib: 12 }); }, bussa() { legno(210, .5); legno(190, .5, .17); },
    zampetta() { legno(330 + random() * 90, .16); soffio('lowpass', 420, 160, .05, .12); }, punta() { legno(250 + random() * 40, .13); }, carica() { voce('triangle', 130, 480, .42, .16, { vib: 13 }); soffio('bandpass', 420, 1500, .40, .16, { a: .2 }); }, spegne() { voce('sine', 1200, 90, .22, .10); soffio('highpass', 5000, 7000, .10, .16); },
    legnetto(v = 1) { voce('triangle', 240 + random() * 90, 130, .09, .05 + .26 * v); soffio('lowpass', 700, 200, .07, .06 + .30 * v); }, carta(v = 1) { soffio('lowpass', 900 + random() * 400, 240, .09, .05 + .34 * v); }, tintinna(v = 1) { const f = 1500 + random() * 900; voce('sine', f, f * .98, .30, .03 + .10 * v); voce('sine', f * 2.7, f * 2.68, .16, .02 + .05 * v); legno(f * .5, .05 + .08 * v); },
    vetro() { soffio('highpass', 3800, 7600, .30, .55); for (let i = 0; i < 7; i++) { const f = 1900 + random() * 3200; voce('sine', f, f * .96, .22, .06, { t: random() * .28 }); } soffio('bandpass', 1600, 500, .10, .5); }, crac() { soffio('bandpass', 1300, 260, .16, .7, { q: 1.4 }); voce('square', 210, 60, .16, .16, { lp: 900 }); for (let i = 0; i < 4; i++) legno(300 + random() * 260, .22, .05 + random() * .30); }, tonfo() { voce('sine', 74, 38, .28, .55); soffio('lowpass', 220, 70, .18, .5); }, risata() { [[620, 700], [560, 640], [600, 660], [470, 540]].forEach(([a, z], i) => voce('triangle', a, z, .10, .09, { t: i * .11 })); }, lettera() { legno(520 + random() * 120, .05); }
  };
  return {
    suona(n, v) { if (vivo() && SUONI[n]) try { SUONI[n](v); } catch (e) { console.warn('banda:', n, e.message); } }, nomi: Object.keys(SUONI),
    set umore(u) { if (u !== umore) { umore = u; b = 0; quando = 0; } }, get umore() { return umore; },
    /* la musica: si guarda avanti un quarto di secondo. k: quanto e' vicino (0..1), ronza: quanto la mosca */
    batti(k = 0, ronza = 0) {
      if (!vivo()) return; if (ronza > .02 || ron) { if (!ron) { const o = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(); o.type = 'sawtooth'; f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = 2; g.gain.value = 0; o.connect(f); f.connect(g); g.connect(out); o.start(); ron = { o, g }; } ron.o.frequency.value = 170 + 70 * ronza + 22 * sin(AC.currentTime * 11); ron.g.gain.value += (ronza * ronza * .13 - ron.g.gain.value) * .2; }
      if (!umore || umore === 'zitto') return; const V = { fuori: .52, cerca: .50, insegue: .165, conta: 1 }[umore] || .5; if (quando < AC.currentTime) quando = AC.currentTime + .05;
      while (quando < AC.currentTime + .25) { const t = quando - AC.currentTime, s = b % 2 ? .07 : 0;
        if (umore === 'fuori') { const n = GIOSTRA[b % GIOSTRA.length]; if (b % 3 !== 2 || random() < .5) vibra(n + (random() < .06 ? 1 : 0), .045, t); if (b % 3 === 0) basso(b % 6 ? 40 : 45, .10, t); }
        else if (umore === 'cerca') { if (b % 4 === 0) basso([33, 33, 36, 32][floor(b / 4) % 4] + 12, .13 + k * .08, t); if (b % 4 === 2 && random() < .7) spazzola(.022, t); if (random() < .20 + k * .25) vibra(VIBRA[random() * VIBRA.length | 0] - (k > .5 ? 12 : 0), .030 + k * .03, t + s); if (k > .45 && b % 2) legno(620, .05 * k, t); if (k > .7) basso(45, .10, t + .25); }
        else if (umore === 'insegue') { basso(CACCIA[b % CACCIA.length] - 0, .26, t); charl(b % 2 ? .05 : .025, t + s * .4); if (b % 8 === 0) [57, 63, 66].forEach(n => tromba(n, .055, .12, t)); if (b % 8 === 3) [58, 64, 67].forEach(n => tromba(n, .05, .10, t)); if (b % 16 > 11) legno(980 + (b % 4) * 130, .08, t); }
        quando += V; b++; }
    },
    zitta() { umore = 'zitto'; if (ron) ron.g.gain.value = 0; }
  };
}
