/* =========================================================
   L'ORRORE CHE CRESCE — ogni stanza e' peggio di quella prima. Poche cose,
   che costano poco: scritte e disegni sui muri, il colore dell'aria che va
   dal blu della notte al rosso, la luce che muore per qualche secondo,
   quello che si sente dietro il muro. E il carillon: piu' e' vicino il
   bambino ombra, piu' forte suona, e piu' stona.
   ========================================================= */
import * as T from 'three';
const { sin, min, max, PI, random } = Math, caso = (a, b) => a + random() * (b - a);
const SCRITTE = [
  ['buonanotte', 'uno due tre', 'la mamma torna'],
  ['non girarti', 'li senti?', 'sono sveglio'],
  ['guardalo. non smettere', 'ha fame', 'non era un sogno'],
  ['sta arrivando', 'corri piano', 'sente i passi', 'adesso tocca a te'],
  ['non è mio fratello', 'mangia anche il gatto', 'ho contato i denti'],
  ['sei sempre qui', 'dentro il muro ci sono io', 'non svegliarti', 'mamma non c\'è', 'apri la bocca']
];
export function creaOrrore({ ctx, casa, hi, suono, say }) {
  const ray = new T.Raycaster(), v = new T.Vector3(), w = new T.Vector3(); let S = null, n = 1, evT = 9, buio = 0, tremola = 0, mats = [];
  const rosso = new T.Color(0x260609), blu = new T.Color(0x111a22), luna0 = new T.Color(), aria = new T.Color();

  /* ---- sui muri ---- */
  function foglio(k) {   // una scritta col dito, o un disegno da bambino
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const f = c.getContext('2d'), sangue = n > 3 || random() < .3, col = sangue ? 'rgba(96,6,4,' : 'rgba(18,12,12,'; f.lineCap = f.lineJoin = 'round';
    if (k === 'disegno') {   // lui, grande, coi denti; e uno piccolo
      const om = (x, y, h, chi) => { for (let g = 0; g < 3; g++) { const j = () => caso(-3, 3); f.strokeStyle = col + '.75)'; f.lineWidth = h * .035 + 1; f.beginPath(); f.moveTo(x + j(), y - h * .62); f.lineTo(x + j(), y - h * .28); f.lineTo(x - h * .12 + j(), y); f.moveTo(x + j(), y - h * .28); f.lineTo(x + h * .12 + j(), y); f.moveTo(x - h * .22 + j(), y - h * .34); f.lineTo(x + j(), y - h * .56); f.lineTo(x + h * .22 + j(), y - h * .36); f.stroke(); } f.fillStyle = chi ? 'rgba(8,4,4,.9)' : col + '.5)'; f.beginPath(); f.ellipse(x, y - h * .76, h * .15, h * .17, 0, 0, 7); f.fill(); if (chi) { f.fillStyle = 'rgba(220,20,10,.95)'; for (const s of [-1, 1]) { f.beginPath(); f.arc(x + s * h * .055, y - h * .79, h * .022, 0, 7); f.fill(); } f.strokeStyle = 'rgba(230,210,180,.85)'; f.lineWidth = 2; f.beginPath(); for (let i = 0; i < 9; i++) f.lineTo(x - h * .09 + i * h * .0225, y - h * (.68 + (i % 2) * .03)); f.stroke(); } };
      om(330, 244, 226, true); om(150, 240, 74, false); if (n > 4) { f.strokeStyle = col + '.8)'; f.lineWidth = 5; for (let i = 0; i < 22; i++) { f.beginPath(); f.moveTo(110 + caso(0, 80), 160 + caso(0, 60)); f.lineTo(110 + caso(0, 80), 180 + caso(0, 60)); f.stroke(); } }
    } else {
      let s = 78; do f.font = `${s -= 3}px "Segoe Print","Bradley Hand","Comic Sans MS",cursive`; while (f.measureText(k).width > 440); f.textAlign = 'left'; let x = 256 - f.measureText(k).width / 2; for (const ch of k) { f.save(); f.translate(x, 128 + caso(-7, 7)); f.rotate(caso(-.12, .12)); for (let g = 0; g < 3; g++) { f.fillStyle = col + '.5)'; f.fillText(ch, caso(-2, 2), caso(-2, 2)); } f.restore(); const l = f.measureText(ch).width; if (sangue && ch !== ' ' && random() < .45) { const gx = x + l * caso(.2, .8), gl = caso(20, 100); f.fillStyle = col + '.75)'; f.fillRect(gx, 132, caso(2, 5), gl); f.beginPath(); f.arc(gx + 2, 132 + gl, 4, 0, 7); f.fill(); } x += l; }
    }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = new T.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: sangue ? .35 : .05 }); mats.push(m); return m;
  }
  const API = {
    /* una stanza nuova */
    vesti(stanza, liv) {
      S = stanza; n = liv; for (const m of mats) { m.map.dispose(); m.dispose(); } mats = []; evT = caso(9, 15); buio = tremola = 0; const G = S.g; G.updateWorldMatrix(true, true); const T1 = SCRITTE[min(SCRITTE.length, liv) - 1], voglio = [T1[random() * T1.length | 0]]; if (liv > 1) voglio.push('disegno'); if (liv > 3) voglio.push(T1[random() * T1.length | 0]); if (liv > 5) voglio.push('disegno', SCRITTE[5][random() * 5 | 0]);
      const messi = []; for (const k of voglio) for (let p = 0; p < 14; p++) {
        const lato = random() * 4 | 0, L = lato < 2, s = lato & 1 ? 1 : -1, u = caso(-9.5, 9.5), y = caso(3.4, 6.2); v.set(L ? s * 14.96 : u, y, L ? u : s * 16.96); if (messi.some(q => q.distanceTo(v) < 7)) continue; w.set(L ? -s : 0, 0, L ? 0 : -s);
        ray.set(casa.localToWorld(v.clone().addScaledVector(w, 6)), w.clone().negate()); ray.far = 7; const h = ray.intersectObject(G, true)[0]; if (!h || h.distance < 5.4) continue; const m = new T.Mesh(new T.PlaneGeometry(k === 'disegno' ? 5.6 : 6.4, k === 'disegno' ? 2.8 : 3.2), foglio(k)); m.position.copy(v).addScaledVector(w, 6 - h.distance + .05); m.rotation.y = L ? (s > 0 ? -PI / 2 : PI / 2) : (s > 0 ? PI : 0); m.rotation.z = caso(-.08, .08); m.raycast = () => { }; m.renderOrder = 2; G.add(m); messi.push(v.clone()); break;
      }
      if (S.luci && S.luci.luna) { luna0.copy(S.luci.luna.color); S.luci.luna.color.lerp(new T.Color(0xff2a18), max(0, min(.85, (liv - 1) * .17))); }
    },
    aria: liv => aria.copy(blu).lerp(rosso, min(1, max(0, (liv - 1) * .2))),
    /* vicino: 0…1 quanto e' vicino il bambino ombra (0 = non c'e') */
    anima(t, dt, vicino, base) {
      if (!S) return; if ((evT -= dt) < 0) { evT = caso(11, 20) / (1 + min(1, n * .09)); const c = random();
        if (n > 1 && c < .34) { buio = caso(1.1, 1.6 + min(1.6, n * .2)); suono('spegne'); } else if (c < .55) { suono('bussa'); } else if (c < .74 && n > 2) { suono('risata', .5); } else if (c < .9) { suono('gratta'); } else { suono('sussurro', .8); tremola = 1.2; } }
      if (vicino > .45 && random() < dt * 2.4 * vicino) tremola = max(tremola, .3); buio = max(0, buio - dt); tremola = max(0, tremola - dt);
      S.buio(base * (buio > 0 ? .10 + (random() < .06 ? .5 : 0) : 1) * (tremola > 0 ? (random() < .4 ? .25 : 1) : 1)); carillon(vicino, t);
    },
    zitto() { if (nota) nota.t = 1e9; S = null; }
  };

  /* il carillon: una ninna nanna di otto note, scordata */
  let nota = null; const NINNA = [659, 523, 587, 494, 523, 440, 494, 415];
  function carillon(k, t) {
    if (k < .04) { if (nota) nota.t = 0; return; } nota ||= { t: 0, i: 0 }; if (t < nota.t) return; nota.t = t + .62 - k * .16 + random() * .05;
    try { const AC = ctx.listener.context; if (AC.state !== 'running') return; const f = NINNA[nota.i++ % 8] * (1 + (random() - .5) * .05 * k) * (nota.i % 16 > 8 ? .5 : 1), t0 = AC.currentTime, g = AC.createGain(); g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.05 + .13 * k * k, t0 + .008); g.gain.exponentialRampToValueAtTime(.0004, t0 + 1.3); g.connect(ctx.listener.getInput()); for (const [m, v0] of [[1, 1], [3.01, .25]]) { const o = AC.createOscillator(), a = AC.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f * m, t0); o.frequency.linearRampToValueAtTime(f * m * (1 - .03 * k), t0 + 1.2); a.gain.value = v0; o.connect(a); a.connect(g); o.start(t0); o.stop(t0 + 1.35); } } catch (e) { }
  }
  return API;
}
