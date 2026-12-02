/* =========================================================
   IL MIX — tutti i suoni del sito 3D passano da qui.
   Prima ogni stanza attaccava i suoi rumori dritti alle casse
   (AC.destination): niente volume comune, il «suono: no» non li
   spegneva, e gli spari a rumore bianco bucavano tutto.
   Adesso:
     · ogni collegamento diretto alle casse viene girato sul
       volume del sito (listener), così il muto spegne davvero tutto
     · il volume del sito passa da una catena sola:
         taglio dei bassi sporchi → acuti smussati → un po' di stanza
         (riverbero corto, la colla) → compressore → limitatore
       così i suoni stanno nello stesso posto invece di sbattere
   ========================================================= */
export function creaMix(listener, opt = {}) {
  const AC = listener.context, DEST = AC.destination, IN = listener.getInput();
  if (AC.__mix) return AC.__mix;

  // 1. chi si attacca alle casse viene girato sul volume del sito
  const connetti = AudioNode.prototype.connect;
  let catena = null;
  AudioNode.prototype.connect = function (dest, ...resto) {
    if (dest === DEST && this.context === AC && catena && !catena.has(this)) return connetti.call(this, IN, ...resto);
    return connetti.call(this, dest, ...resto);
  };

  // 2. la catena
  const hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 32; hp.Q.value = 0.6;
  const fango = AC.createBiquadFilter(); fango.type = 'peaking'; fango.frequency.value = 260; fango.Q.value = 0.9; fango.gain.value = -2.5;   // il rimbombo dei sintetizzatori
  const duro = AC.createBiquadFilter(); duro.type = 'peaking'; duro.frequency.value = 3200; duro.Q.value = 1.1; duro.gain.value = -4;       // dove il rumore bianco fa male
  const acuti = AC.createBiquadFilter(); acuti.type = 'highshelf'; acuti.frequency.value = 7000; acuti.gain.value = -6;
  const secco = AC.createGain(); secco.gain.value = 1;
  const mandata = AC.createGain(); mandata.gain.value = 0.16;
  const verb = AC.createConvolver(); verb.buffer = stanza(AC, 1.6);
  const verbLP = AC.createBiquadFilter(); verbLP.type = 'lowpass'; verbLP.frequency.value = 3500;
  const comp = AC.createDynamicsCompressor(); comp.threshold.value = -22; comp.knee.value = 14; comp.ratio.value = 3.2; comp.attack.value = 0.008; comp.release.value = 0.28;
  const lim = AC.createDynamicsCompressor(); lim.threshold.value = -6; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.12;
  const master = AC.createGain(); master.gain.value = opt.volume ?? 0.62;

  catena = new Set([listener.gain, hp, fango, duro, acuti, secco, mandata, verb, verbLP, comp, lim, master]);
  try { listener.gain.disconnect(); } catch (e) { }
  connetti.call(listener.gain, hp);
  connetti.call(hp, fango); connetti.call(fango, duro); connetti.call(duro, acuti);
  connetti.call(acuti, secco); connetti.call(secco, comp);
  connetti.call(acuti, mandata); connetti.call(mandata, verb); connetti.call(verb, verbLP); connetti.call(verbLP, comp);
  connetti.call(comp, lim); connetti.call(lim, master); connetti.call(master, DEST);

  const mix = {
    master, comp, verb: mandata,
    // ogni stanza può chiedere più o meno «aria» (fuori: tanta, la cucina: poca)
    aria(v, t = 1.2) { try { mandata.gain.setTargetAtTime(v, AC.currentTime, t / 3); } catch (e) { } },
    volume(v) { master.gain.setTargetAtTime(v, AC.currentTime, 0.1); }
  };
  AC.__mix = mix;
  return mix;
}

// un riverbero sintetico: rumore che si spegne, scuro, con le prime riflessioni
function stanza(AC, sec) {
  const n = Math.floor(AC.sampleRate * sec), b = AC.createBuffer(2, n, AC.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n, x = Math.random() * 2 - 1;
      lp += (x - lp) * (0.35 - t * 0.25);   // si scurisce mentre si spegne
      d[i] = lp * Math.pow(1 - t, 2.6) * (i < AC.sampleRate * 0.012 ? i / (AC.sampleRate * 0.012) : 1);
    }
    [0.013, 0.021, 0.034].forEach((s, k) => { const j = Math.floor(s * AC.sampleRate * (1 + c * 0.07)); if (j < n) d[j] += 0.5 / (k + 1); });
  }
  return b;
}
