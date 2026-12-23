/* NOTTE 04 · LA MUSICA E I RUMORI: tutto sintetizzato, niente file. La musica sale quando sale il pericolo. */
export function creaSuono(ctx) {
  const AC = ctx.listener.context, OUT = ctx.listener.getInput(), vivo = () => AC.state === 'running';
  const g = (v, d = OUT) => { const q = AC.createGain(); q.gain.value = v; q.connect(d); return q; };
  const bus = g(0), fx = g(.9), mus = g(.5, bus); const eco = AC.createDelay(1); eco.delayTime.value = .4891; const ef = g(.36, eco); eco.connect(ef); eco.connect(mus); const mandata = g(.5, eco);
  let rum = null; const noise = () => { if (!rum) { rum = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = rum.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = AC.createBufferSource(); s.buffer = rum; s.loop = true; return s; };
  const tono = (t, tipo, f0, f1, dur, vol, dove = fx, att = .004, filtro = 0) => { const o = AC.createOscillator(), a = AC.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(12, f1), t + dur); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(vol, t + att); a.gain.exponentialRampToValueAtTime(.0004, t + dur); if (filtro) { const q = AC.createBiquadFilter(); q.type = 'lowpass'; q.Q.value = 6; q.frequency.setValueAtTime(filtro, t); q.frequency.exponentialRampToValueAtTime(Math.max(80, filtro * .25), t + dur); o.connect(q); q.connect(a); } else o.connect(a); a.connect(dove); o.start(t); o.stop(t + dur + .02); };
  const soffio = (t, tipo, f0, f1, q, dur, vol, dove = fx, att = .004) => { const n = noise(), b = AC.createBiquadFilter(), a = AC.createGain(); b.type = tipo; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(vol, t + att); a.gain.exponentialRampToValueAtTime(.0004, t + dur); n.connect(b); b.connect(a); a.connect(dove); n.start(t, Math.random()); n.stop(t + dur + .02); };

  const FX = {
    scatto: (t, v) => { soffio(t, 'bandpass', 500, 3200, 1.2, .22, .22 * v); tono(t, 'sine', 210, 70, .2, .12 * v); },
    salto: (t, v) => soffio(t, 'bandpass', 700, 300, 1, .12, .07 * v), salto2: (t, v) => { soffio(t, 'highpass', 900, 3800, 1, .2, .1 * v); tono(t, 'triangle', 260, 620, .16, .05 * v); },
    atterra: (t, v) => { soffio(t, 'lowpass', 420, 90, 1, .2, .34 * v); tono(t, 'sine', 90, 42, .18, .28 * v); }, presa: (t, v) => soffio(t, 'bandpass', 1500, 500, 2, .1, .1 * v),
    gancio: (t, v) => { tono(t, 'square', 900, 180, .09, .06 * v); soffio(t, 'bandpass', 2600, 6000, 4, .5, .1 * v); tono(t + .03, 'sawtooth', 120, 420, .42, .03 * v); },
    passo: (t, v) => { soffio(t, 'lowpass', 520 + Math.random() * 200, 160, 1, .07, .13 * v); soffio(t + .012, 'bandpass', 2400 + Math.random() * 900, 1500, 1.2, .05, .035 * v); },
    pozza: (t, v) => { soffio(t, 'bandpass', 1500 + Math.random() * 800, 700, .9, .16, .10 * v); soffio(t, 'lowpass', 480, 140, 1, .08, .1 * v); },
    laser: (t, v) => { tono(t, 'sawtooth', 1400, 220, .16, .06 * v); tono(t, 'square', 700, 90, .1, .03 * v); }, torretta: (t, v) => tono(t, 'square', 620, 160, .07, .035 * v),
    urlo: (t, v) => { tono(t, 'sawtooth', 190 + Math.random() * 90, 480, .16, .035 * v, fx, .03, 1600); tono(t + .14, 'sawtooth', 480, 130, .4, .04 * v, fx, .02, 1500); },
    graffio: (t, v) => soffio(t, 'bandpass', 3200, 800, 1.6, .13, .16 * v), carica: (t, v) => { tono(t, 'sawtooth', 60, 140, .7, .14 * v, fx, .1, 500); },
    bum: (t, v) => { soffio(t, 'lowpass', 1500, 60, .6, .95, .65 * v); tono(t, 'sine', 120, 26, .7, .55 * v); soffio(t + .05, 'bandpass', 500, 120, .7, 1.4, .13 * v); },
    pesta: (t, v) => { tono(t, 'sine', 82, 22, .9, .75 * v); soffio(t, 'lowpass', 400, 50, .7, .7, .45 * v); }, mira: (t, v) => { for (let i = 0; i < 3; i++) tono(t + i * .13, 'square', 1250, 1250, .05, .03 * v); },
    teste: (t, v) => { tono(t, 'triangle', 880, 1320, .09, .05 * v); }, cassa: (t, v) => [523, 659, 784, 1047].forEach((f, i) => tono(t + i * .07, 'triangle', f, f, .32, .06 * v)),
    preso: (t, v) => { [110, 165, 220, 330, 440, 660].forEach((f, i) => tono(t + i * .06, 'sawtooth', f, f, 1.9, .05 * v, fx, .05, 2600)); soffio(t, 'highpass', 200, 9000, .5, 1.1, .16 * v); FX.pesta(t, .7 * v); },
    allarme: (t, v) => { for (let i = 0; i < 3; i++) { tono(t + i * .55, 'sawtooth', 280, 420, .28, .07 * v, fx, .02, 1200); tono(t + i * .55 + .27, 'sawtooth', 420, 270, .26, .06 * v, fx, .02, 1200); } },
    compra: (t, v) => { tono(t, 'square', 660, 660, .06, .04 * v); tono(t + .07, 'square', 990, 990, .12, .04 * v); }, no: (t, v) => tono(t, 'square', 170, 120, .18, .05 * v),
    tuono: (t, v) => { soffio(t, 'lowpass', 260, 40, .5, 4.2, .42 * v, fx, .06); soffio(t + .25, 'lowpass', 130, 35, .5, 5, .34 * v, fx, .3); }, sirena: (t, v) => { for (let i = 0; i < 4; i++) { tono(t + i * 1.3, 'sine', 520, 760, .66, .011 * v, mandata, .2); tono(t + i * 1.3 + .65, 'sine', 760, 520, .66, .011 * v, mandata, .1); } }
  };
  const ult = {};
  function suono(nome, v = 1) { if (!vivo() || v < .03 || !FX[nome]) return; const t = AC.currentTime; if (t - (ult[nome] || -1) < .035) return; ult[nome] = t; FX[nome](t, v); }

  /* la musica: 98 battiti, quattro strati che entrano col pericolo */
  const BASSO = [[0, 0, 12, 0, 0, 0, 10, 0], [-4, -4, 8, -4, -4, -4, 3, -4], [3, 3, 15, 3, 3, 3, 10, 3], [-2, -2, 10, -2, -2, 5, 8, 7]], ACC = [[0, 3, 7, 14], [-4, 0, 3, 7], [3, 7, 10, 14], [-2, 2, 5, 12]], ARP = [0, 7, 12, 15, 19, 15, 12, 7, 3, 10, 14, 19, 22, 14, 10, 3], hz = n => 55 * Math.pow(2, n / 12);
  let passo = 0, quando = 0, peric = 0, acceso = false, boss = 0, pio = null, ton = 12, sir = 40; const S16 = 60 / 98 / 4;
  function nota(i, t) {
    const b = (i >> 5) % 4, q = i % 16, k = peric;
    if (i % 32 === 0) for (const n of ACC[b]) for (const d of [-.06, .05]) tono(t, 'sawtooth', hz(n + 12 + d), hz(n + 12 + d), S16 * 34, .014 + .004 * k, mus, 1.1, 700 + k * 900);
    if (i % 2 === 0 && (k > .18 || q % 8 === 0)) { const n = BASSO[b][(i >> 1) % 8] - (boss ? 0 : 0); tono(t, 'sawtooth', hz(n), hz(n), S16 * (k > .5 ? 1.7 : 3), .10 + .05 * k, mus, .005, 260 + k * 900); tono(t, 'sine', hz(n), hz(n), S16 * 2, .09, mus); }
    if (k > .3 || (i >> 6) % 2) { const n = ARP[(i * (boss ? 3 : 1)) % 16] + [0, -4, 3, -2][b] + 24; if (q % (k > .6 ? 1 : 2) === 0) tono(t, 'square', hz(n), hz(n), .16, .011 + .008 * k, mandata, .003, 2200 + 1800 * Math.sin(i * .03)); }
    if (k > .42 && q % 4 === 0) { tono(t, 'sine', 150, 42, .2, .42 * k, mus); soffio(t, 'lowpass', 2200, 300, .7, .02, .1 * k, mus); }
    if (k > .55 && q % 8 === 4) { soffio(t, 'bandpass', 1900, 1200, .7, .16, .15 * k, mus); tono(t, 'triangle', 220, 150, .1, .1 * k, mus); }
    if (k > .35) soffio(t, 'highpass', 7800, 8600, .7, q % 4 === 2 ? .08 : .028, (q % 4 === 2 ? .05 : .025) * k, mus);
  }
  let zitta = false;
  return {
    suono, tace(si) { if (si === zitta) return; zitta = si; mus.gain.setTargetAtTime(si ? 0 : .5, AC.currentTime, .3); },   // quando suona una canzone vera, la musica sintetica si leva di mezzo
    attiva(v) { acceso = v; if (v && AC.state !== 'closed') { if (!pio) { const n = noise(), a = AC.createBiquadFilter(), b = AC.createBiquadFilter(); a.type = 'highpass'; a.frequency.value = 450; b.type = 'lowpass'; b.frequency.value = 5200; pio = { gn: g(0), b }; n.connect(a); a.connect(b); b.connect(pio.gn); n.start(); pio.n = n; } quando = 0; } bus.gain.setTargetAtTime(v ? 1 : 0, AC.currentTime, .4); if (!v && pio) { pio.gn.gain.setTargetAtTime(0, AC.currentTime, .3); } },
    update(dt, pericolo, capo, altezza) {
      if (!acceso || !vivo()) return; peric += (pericolo - peric) * Math.min(1, dt * (pericolo > peric ? 1.6 : .35)); boss = capo; const t = AC.currentTime;
      if (quando < t - .3) quando = t + .05; while (quando < t + .16) { nota(passo++, quando); quando += S16; }
      if (pio) { pio.gn.gain.setTargetAtTime(.020 + Math.min(.02, altezza * .0007), t, .5); }
      if ((sir -= dt) < 0) { sir = 45 + Math.random() * 60; suono('sirena', .8); }
    }
  };
}
