/* NOTTE 04 · L'ATLANTE: tutte le insegne, i manifesti e gli schermi in una tela sola.
   Nelle insegne al neon i canali sono dati, non colori: rosso = il tubo acceso, verde = il pannello
   e l'alone, blu = la seconda tinta. Il colore lo mette lo shader, cosi' la stessa scritta vale per tutti. */
import * as T from 'three';

const VERT = ['HOTEL', 'OCCHI', 'KAOSS', 'LIMINAL', 'LUCIDUS', 'EDWARD', 'NOTTE', 'PIOGGIA', 'BRODO', 'DENTI', 'SOGNI', 'PETALI', 'BAR 04', 'DORMI', 'CARNE', 'METRO'];
const ORIZ = ['EDWARD INDUSTRIES', 'NON GUARDARE IN ALTO', 'OCCHI USATI', 'BRODO CALDO', 'DIO È CHIUSO', 'FIORI FRESCHI', 'SOGNI A ORE', 'RIPARO DENTI', 'LAVANDERIA', 'LIMINAL.EXE', 'RADIO KAOSS', 'LUCIDUS CO.', 'PRESTITI', 'APERTO SEMPRE', 'VIA DEI MANIFESTI', 'IL MERCATO'];
const MANI = [['LA PARANOIA', 'DI DIO', 'DEVE ESSERE', 'PUNITA'], ['NIENTE', 'PERDONO', 'PER IL', 'CREATORE'], ['NON', 'GUARDARE', 'IN ALTO'], ['EDWARD WHITE', 'HA UCCISO', 'DIO'], ['OBBEDISCI', 'SORRIDI', 'DORMI'], ['LO SCHERMO', 'TI VEDE'], ['LA NOTTE', 'È GRATIS'], ['CERCASI', 'TESTA']];

/* celle: [x, y, w, h] su una tela di 2048 */
export const CELLE = {
  v: VERT.map((_, i) => [i * 128, 0, 128, 512]),
  o: ORIZ.map((_, i) => [(i % 4) * 512, 512 + (i >> 2) * 128, 512, 128]),
  m: MANI.map((_, i) => [i * 256, 1024, 256, 512]),
  s: [0, 1, 2, 3].map(i => [i * 512, 1536, 512, 512])
};
export const uvCella = c => { const p = 2; return [(c[0] + p) / 2048, 1 - (c[1] + c[3] - p) / 2048, (c[0] + c[2] - p) / 2048, 1 - (c[1] + p) / 2048]; };

/* testi: { VERT, ORIZ, MANI } per un altro posto (la piazza del sito): stesse celle, altre parole */
export function atlante(hi, testi = {}) {
  const VE = testi.VERT || VERT, OR = testi.ORIZ || ORIZ, MA = testi.MANI || MANI;
  const N = hi ? 2048 : 1024, K = N / 2048, c = document.createElement('canvas'); c.width = c.height = N;
  const f = c.getContext('2d'); f.scale(K, K);
  let s = 41; const rnd = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296);
  const FONT = '"Arial Narrow",Impact,"Helvetica Neue",Arial,sans-serif';
  const dentro = (r, fn) => { f.save(); f.beginPath(); f.rect(...r); f.clip(); f.translate(r[0], r[1]); fn(r[2], r[3]); f.restore(); };
  // il tubo: alone largo (verde), tubo (rosso), anima
  const tubo = (disegna, lw) => {
    f.lineJoin = f.lineCap = 'round'; f.globalCompositeOperation = 'lighter';
    for (const [w, a] of [[lw * 5, .10], [lw * 3.2, .14], [lw * 2, .2]]) { f.lineWidth = w; f.strokeStyle = `rgba(0,255,0,${a})`; disegna(true); }
    f.lineWidth = lw; f.strokeStyle = 'rgba(255,40,0,.95)'; disegna(true);
    f.globalCompositeOperation = 'source-over';
  };
  const misura = (t, max, h, peso = 700) => { let d = h; do { f.font = `${peso} ${d}px ${FONT}`; d -= 3; } while (f.measureText(t).width > max && d > 12); return d; };

  VE.forEach((t, i) => dentro(CELLE.v[i], (w, h) => {
    const pieno = i % 3 === 0;
    f.fillStyle = 'rgba(0,26,0,1)'; f.fillRect(5, 5, w - 10, h - 10);
    if (pieno) { f.fillStyle = 'rgba(150,120,0,1)'; f.fillRect(9, 9, w - 18, h - 18); }
    else tubo(() => { f.beginPath(); f.roundRect(13, 13, w - 26, h - 26, 14); f.stroke(); }, 4);
    const L = [...t], p = (h - 56) / L.length; f.textAlign = 'center'; f.textBaseline = 'middle'; f.font = `700 ${Math.min(92, p * 1.12)}px ${FONT}`;
    L.forEach((ch, k) => { const y = 32 + p * (k + .5); if (pieno) { f.fillStyle = '#000'; f.fillText(ch, w / 2, y); } else tubo(() => f.strokeText(ch, w / 2, y), 5); });
    if (pieno) { f.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < h; y += 5) f.fillRect(0, y, w, 1.4); }
  }));
  OR.forEach((t, i) => dentro(CELLE.o[i], (w, h) => {
    const modo = i % 4;
    f.fillStyle = 'rgba(0,22,0,1)'; f.fillRect(4, 4, w - 8, h - 8); f.textAlign = 'center'; f.textBaseline = 'middle';
    if (modo === 0) { f.fillStyle = 'rgba(170,140,0,1)'; f.fillRect(8, 8, w - 16, h - 16); misura(t, w - 50, 84, 900); f.fillStyle = '#000'; f.fillText(t, w / 2, h / 2 + 4); f.fillStyle = 'rgba(0,0,255,1)'; f.fillRect(8, h - 20, w - 16, 5); }
    else if (modo === 1) { misura(t, w - 60, 84); tubo(() => f.strokeText(t, w / 2, h / 2 + 4), 4.5); }
    else if (modo === 2) { misura(t, w - 70, 66); tubo(() => f.strokeText(t, w / 2, h / 2 - 6), 4); f.fillStyle = 'rgba(0,0,230,1)'; f.fillRect(34, h - 26, w - 68, 6); tubo(() => { f.beginPath(); f.roundRect(14, 12, w - 28, h - 24, 12); f.stroke(); }, 3.5); }
    else { misura(t, w - 60, 78, 900); f.fillStyle = 'rgba(215,60,0,1)'; f.fillText(t, w / 2, h / 2 + 3); f.globalCompositeOperation = 'destination-out'; f.fillStyle = 'rgba(0,0,0,.5)'; for (let y = 0; y < h; y += 6) f.fillRect(0, y, w, 2); f.globalCompositeOperation = 'source-over'; }
  }));
  MA.forEach((R, i) => dentro(CELLE.m[i], (w, h) => {
    const sc = i % 3 === 1; f.fillStyle = sc ? '#8e1712' : ['#cdbf9f', '', '#b9b2a2'][i % 3] || '#c7b896'; f.fillRect(0, 0, w, h);
    f.textAlign = 'center'; f.textBaseline = 'middle';
    const p = (h - 170) / R.length; R.forEach((t, k) => { misura(t, w - 30, Math.min(84, p), 900); f.fillStyle = sc ? '#e8dcc0' : k === 1 ? '#a01712' : '#17130f'; f.fillText(t, w / 2, 40 + p * (k + .5)); });
    // sotto, l'occhio
    f.save(); f.translate(w / 2, h - 74); f.fillStyle = sc ? '#e8dcc0' : '#17130f'; f.beginPath(); f.moveTo(-74, 0); f.quadraticCurveTo(0, -62, 74, 0); f.quadraticCurveTo(0, 62, -74, 0); f.fill(); f.fillStyle = sc ? '#8e1712' : '#cdbf9f'; f.beginPath(); f.arc(0, 0, 26, 0, 7); f.fill(); f.fillStyle = sc ? '#e8dcc0' : '#17130f'; f.beginPath(); f.arc(0, 0, 11, 0, 7); f.fill(); f.restore();
    for (let k = 0; k < 420; k++) { f.fillStyle = rnd() > .5 ? `rgba(20,15,10,${rnd() * .2})` : `rgba(230,220,200,${rnd() * .16})`; f.fillRect(rnd() * w, rnd() * h, rnd() * 26, rnd() * 5); }
    f.fillStyle = 'rgba(40,30,20,.35)'; for (let k = 0; k < 6; k++) f.fillRect(rnd() * w, 0, 2 + rnd() * 7, h * rnd());
  }));
  // gli schermi: la margherita, l'occhio, la pesce rossa, la testa di Edward
  const scan = (w, h) => { f.globalCompositeOperation = 'destination-out'; f.fillStyle = 'rgba(0,0,0,.42)'; for (let y = 0; y < h; y += 6) f.fillRect(0, y, w, 2); f.globalCompositeOperation = 'source-over'; };
  dentro(CELLE.s[0], (w, h) => { f.fillStyle = 'rgba(0,30,18,1)'; f.fillRect(0, 0, w, h); f.translate(w / 2, h / 2); for (let i = 0; i < 18; i++) { f.save(); f.rotate(i / 18 * 6.283); f.fillStyle = `rgba(${150 + i % 2 * 50},110,30,.9)`; f.beginPath(); f.ellipse(0, -140, 27, 92, 0, 0, 7); f.fill(); f.restore(); } f.fillStyle = 'rgba(60,40,255,1)'; f.beginPath(); f.arc(0, 0, 60, 0, 7); f.fill(); f.translate(-w / 2, -h / 2); scan(w, h); });
  dentro(CELLE.s[1], (w, h) => { f.fillStyle = 'rgba(0,26,0,1)'; f.fillRect(0, 0, w, h); f.translate(w / 2, h / 2); f.fillStyle = 'rgba(170,120,0,1)'; f.beginPath(); f.moveTo(-230, 0); f.quadraticCurveTo(0, -210, 230, 0); f.quadraticCurveTo(0, 210, -230, 0); f.fill(); f.fillStyle = 'rgba(20,10,60,1)'; f.beginPath(); f.arc(0, 0, 92, 0, 7); f.fill(); for (let i = 0; i < 60; i++) { f.save(); f.rotate(i / 60 * 6.283); f.fillStyle = 'rgba(60,20,255,.8)'; f.fillRect(-2, 40, 4, 40 + (i * 7 % 12)); f.restore(); } f.fillStyle = 'rgba(255,200,0,1)'; f.beginPath(); f.arc(26, -30, 14, 0, 7); f.fill(); f.translate(-w / 2, -h / 2); scan(w, h); });
  dentro(CELLE.s[2], (w, h) => { f.fillStyle = 'rgba(0,24,10,1)'; f.fillRect(0, 0, w, h); f.fillStyle = 'rgba(220,60,0,1)'; f.textAlign = 'center'; f.font = `900 150px ${FONT}`; f.fillText('EDWARD', w / 2, 200); f.font = `700 60px ${FONT}`; f.fillStyle = 'rgba(0,60,255,1)'; f.fillText('ti vede. ti vuole bene.', w / 2, 300, w - 50); f.fillStyle = 'rgba(200,140,0,1)'; for (let i = 0; i < 20; i++) f.fillRect(34 + i * 22.5, 440 - Math.abs(Math.sin(i * 1.3)) * 80, 13, 20 + Math.abs(Math.sin(i * 1.3)) * 80); scan(w, h); });
  dentro(CELLE.s[3], (w, h) => { f.fillStyle = 'rgba(0,22,14,1)'; f.fillRect(0, 0, w, h); f.fillStyle = 'rgba(230,90,0,1)'; f.textAlign = 'center'; f.font = `900 118px ${FONT}`; f.fillText('LIMINAL', w / 2, 170, w - 40); f.fillText('.EXE', w / 2, 290); f.fillStyle = 'rgba(0,80,255,1)'; f.font = `700 46px ${FONT}`; f.fillText('le stanze non finiscono', w / 2, 400, w - 60); scan(w, h); });

  const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.anisotropy = hi ? 8 : 4; t.premultiplyAlpha = false; return t;
}
