/* =====================================================================
   LE PORTE DELL'HANGAR, VESTITE: quello che si dipinge (in JS, su tela).
   Gli oggetti 3D attorno alle porte li fa Blender (blender/porte.py);
   qui: le ante dipinte a bomboletta col tema della stanza, la tela sul
   cavalletto delle Illustrazioni, i fogli appesi, la scritta ON AIR della
   radio e lo zerbino di «Chi sono». Tutto rosso, osso e nero.
   ===================================================================== */
import { canvas, rng } from '../stanza/tex.js';
import { spray } from '../stanza/graffiti.js';

const ROSSO = '#c4180e', ROSSO_V = '#ff2a1a', OSSO = '#d6d2c4', NERO = '#0b0a0a';

// una linea a bomboletta: alone, tratto, puntini
function tratto(f, pts, w, col, r, chiuso = false) {
  f.save(); f.strokeStyle = col; f.lineCap = 'round'; f.lineJoin = 'round';
  const giro = () => { f.beginPath(); pts.forEach(([x, y], i) => (i ? f.lineTo(x, y) : f.moveTo(x, y))); if (chiuso) f.closePath(); f.stroke(); };
  f.globalAlpha = 0.3; f.shadowColor = col; f.shadowBlur = w * 1.2; f.lineWidth = w * 1.6; giro();
  f.globalAlpha = 0.95; f.shadowBlur = w * 0.25; f.lineWidth = w; giro();
  f.globalAlpha = 0.5; f.shadowBlur = 0; f.fillStyle = col;
  for (let i = 0; i < pts.length * 6; i++) { const [x, y] = pts[Math.floor(r() * pts.length)]; f.fillRect(x + (r() - 0.5) * w * 4, y + (r() - 0.5) * w * 4, 1 + r() * 2, 1 + r() * 2); }
  f.restore();
}
const cerchio = (cx, cy, rx, ry = rx, n = 40, a0 = 0, a1 = Math.PI * 2) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
function colatura(f, x, y, len, w, col) {
  const g = f.createLinearGradient(0, y, 0, y + len); g.addColorStop(0, col); g.addColorStop(0.85, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  f.fillStyle = g; f.fillRect(x, y, w, len);
}
function schizzi(f, r, n, col, x0, y0, x1, y1, grande = 10) {
  f.save(); f.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), s = 2 + r() * grande;
    f.globalAlpha = 0.6 + r() * 0.4; f.beginPath(); f.arc(x, y, s, 0, Math.PI * 2); f.fill();
    for (let k = 0; k < 6; k++) { const a = r() * Math.PI * 2, d = s * (1.3 + r() * 2.5); f.beginPath(); f.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, s * 0.25 * r() + 1, 0, Math.PI * 2); f.fill(); }
  }
  f.restore();
}

/* il coniglio con le ali, il segno del sito («anche i conigli hanno le ali») */
function coniglio(f, cx, cy, s, col, r, w = 8) {
  const P = pts => pts.map(([x, y]) => [cx + x * s, cy + y * s]);
  tratto(f, P(cerchio(0, 0.25, 0.42, 0.34, 30)), w, col, r, true);                   // il corpo
  tratto(f, P(cerchio(0.28, -0.22, 0.2, 0.17, 24)), w, col, r, true);                // la testa
  tratto(f, P([[0.22, -0.36], [0.12, -0.8], [0.2, -0.95], [0.3, -0.78], [0.3, -0.38]]), w, col, r);   // le orecchie
  tratto(f, P([[0.36, -0.36], [0.42, -0.78], [0.52, -0.88], [0.55, -0.7], [0.44, -0.33]]), w, col, r);
  tratto(f, P([[-0.1, 0.02], [-0.45, -0.5], [-0.95, -0.62], [-0.75, -0.35], [-1.05, -0.25], [-0.72, -0.08], [-0.92, 0.08], [-0.45, 0.08]]), w, col, r);   // l'ala
  f.save(); f.fillStyle = col; f.beginPath(); f.arc(cx + 0.33 * s, cy - 0.24 * s, w * 0.7, 0, 7); f.fill(); f.restore();   // l'occhio
}

/* LE ANTE: un disegno solo, che si spacca in due quando la porta si apre. Fondo trasparente:
   sotto si vedono le croci in rilievo della porta stagna. */
export function decoroAnte(id, W, H) {
  const PX = 300, cw = Math.round(W * PX), ch = Math.round(H * PX), c = canvas(cw, ch), f = c.getContext('2d'), r = rng(id.length * 77 + 5);
  f.clearRect(0, 0, cw, ch);
  const titolo = (t, y, size, col = OSSO) => spray(f, t, cw / 2, y, Math.min(size, cw * 0.92 / (t.length * 0.6)), col, id.length, { align: 'center' });
  if (id === 'chi') {
    // la testa di profilo, vuota, col punto di domanda dentro
    const P = pts => pts.map(([x, y]) => [cw * 0.5 + x * cw * 0.36, ch * 0.4 + y * cw * 0.36]);
    tratto(f, P([[0.45, 0.95], [0.42, 0.55], [0.6, 0.35], [0.55, 0.22], [0.68, 0.12], [0.6, 0.02], [0.66, -0.12], [0.55, -0.2], [0.55, -0.55], [0.2, -0.85], [-0.3, -0.85], [-0.65, -0.5], [-0.7, 0.0], [-0.5, 0.4], [-0.45, 0.95]]), 12, ROSSO, r);
    f.save(); f.font = `900 ${cw * 0.42}px Georgia, serif`; f.textAlign = 'center'; f.fillStyle = OSSO; f.shadowColor = OSSO; f.shadowBlur = 14; f.fillText('?', cw * 0.48, ch * 0.47); f.restore();
    colatura(f, cw * 0.47, ch * 0.49, ch * 0.12, 5, OSSO);
    titolo('CHI SONO', ch * 0.8, cw * 0.17, ROSSO);
    spray(f, 'bussa. non risponde nessuno.', cw / 2, ch * 0.88, cw * 0.05, OSSO, 3, { align: 'center', drips: 2 });
  } else if (id === 'kaoss') {
    // la radio che urla: le onde, la scritta KAOSS, la frequenza
    const cx = cw * 0.5, cy = ch * 0.38;
    tratto(f, [[cx - 150, cy - 50], [cx + 150, cy - 50], [cx + 150, cy + 80], [cx - 150, cy + 80]], 10, ROSSO, r, true);
    tratto(f, cerchio(cx - 75, cy + 15, 42, 42, 28), 9, ROSSO, r, true);
    for (let k = 0; k < 4; k++) tratto(f, [[cx + 10, cy - 10 + k * 22], [cx + 120, cy - 10 + k * 22]], 6, OSSO, r);
    tratto(f, [[cx - 110, cy - 50], [cx + 60, cy - 190]], 7, ROSSO, r);
    [60, 110, 160, 210].forEach((rr, k) => tratto(f, cerchio(cx + 60, cy - 190, rr, rr, 20, -1.2, 0.1), 8 - k, k % 2 ? OSSO : ROSSO, r));
    [60, 110, 160].forEach(rr => tratto(f, cerchio(cx + 60, cy - 190, rr, rr, 20, Math.PI - 0.1, Math.PI + 1.0), 6, ROSSO, r));
    titolo('KAOSS', ch * 0.72, cw * 0.24, ROSSO);
    spray(f, 'FM 66.6 · ON AIR', cw / 2, ch * 0.82, cw * 0.07, OSSO, 5, { align: 'center' });
  } else if (id === 'visual') {
    // l'occhio fatto di pixel
    const cx = cw * 0.5, cy = ch * 0.36, R = cw * 0.4;
    tratto(f, [...cerchio(cx, cy + R * 0.55, R, R * 0.75, 24, -Math.PI * 0.82, -Math.PI * 0.18)], 12, ROSSO, r);
    tratto(f, [...cerchio(cx, cy - R * 0.55, R, R * 0.75, 24, Math.PI * 0.18, Math.PI * 0.82)], 12, ROSSO, r);
    const q = cw * 0.045;
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
      const d = Math.hypot(x, y); if (d > 4.3) continue;
      f.fillStyle = d < 1.6 ? NERO : (d < 3.2 ? ROSSO : OSSO); f.globalAlpha = d < 1.6 ? 1 : 0.55 + r() * 0.45;
      f.fillRect(cx + x * q - q / 2 + 1, cy + y * q - q / 2 + 1, q - 2, q - 2);
    }
    f.globalAlpha = 1; f.fillStyle = OSSO; f.fillRect(cx + q * 0.3, cy - q * 1.2, q * 0.8, q * 0.8);
    for (let k = 0; k < 9; k++) { f.fillStyle = OSSO; f.globalAlpha = 0.7; f.fillRect(cw * 0.06, ch * 0.08 + k * ch * 0.07, cw * 0.06, ch * 0.04); f.fillRect(cw * 0.88, ch * 0.08 + k * ch * 0.07, cw * 0.06, ch * 0.04); }
    f.globalAlpha = 1;
    titolo('VISUAL', ch * 0.72, cw * 0.2, ROSSO);
    spray(f, '& AI · REC ●', cw / 2, ch * 0.82, cw * 0.08, OSSO, 7, { align: 'center' });
  } else if (id === 'cosmo') {
    // la luna, le stelle, una costellazione, il pianeta con l'anello
    f.save(); f.fillStyle = OSSO; f.shadowColor = OSSO; f.shadowBlur = 20; f.beginPath(); f.arc(cw * 0.32, ch * 0.2, cw * 0.14, 0, 7); f.fill();
    f.globalCompositeOperation = 'destination-out'; f.shadowBlur = 0; f.beginPath(); f.arc(cw * 0.38, ch * 0.18, cw * 0.13, 0, 7); f.fill(); f.restore();
    const st = []; for (let k = 0; k < 70; k++) st.push([r() * cw, r() * ch * 0.62]);
    st.forEach(([x, y]) => { f.fillStyle = r() < 0.2 ? ROSSO_V : OSSO; f.globalAlpha = 0.5 + r() * 0.5; f.fillRect(x, y, 2 + r() * 3, 2 + r() * 3); }); f.globalAlpha = 1;
    const co = [[0.55, 0.1], [0.66, 0.16], [0.74, 0.12], [0.8, 0.22], [0.72, 0.3], [0.62, 0.27]].map(([x, y]) => [x * cw, y * ch]);
    tratto(f, co, 3, OSSO, r); co.forEach(([x, y]) => { f.fillStyle = OSSO; f.beginPath(); f.arc(x, y, 7, 0, 7); f.fill(); });
    tratto(f, cerchio(cw * 0.5, ch * 0.46, cw * 0.15, cw * 0.15, 30), 10, ROSSO, r, true);
    tratto(f, cerchio(cw * 0.5, ch * 0.46, cw * 0.3, cw * 0.07, 36, 0.15, Math.PI - 0.15), 7, ROSSO, r);
    titolo('MEMORIE', ch * 0.72, cw * 0.17, ROSSO);
    spray(f, 'DEL COSMO', cw / 2, ch * 0.81, cw * 0.1, OSSO, 9, { align: 'center' });
  } else if (id === 'codice') {
    // la porta dell'hotel: la chiave grande col cartellino, le stelle, il «non disturbare»
    const cx = cw * 0.5;
    for (let k = 0; k < 5; k++) { f.save(); f.translate(cw * (0.18 + k * 0.16), ch * 0.1); f.fillStyle = k < 3 ? OSSO : 'rgba(214,210,196,.35)'; f.shadowColor = OSSO; f.shadowBlur = 8; f.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? 13 : 32; f.lineTo(Math.cos(a) * q, Math.sin(a) * q); } f.closePath(); f.fill(); f.restore(); }
    tratto(f, cerchio(cx - 140, ch * 0.33, 62, 62, 30), 14, OSSO, r, true);              // l'anello della chiave
    tratto(f, cerchio(cx - 140, ch * 0.33, 24, 24, 16), 8, OSSO, r, true);
    tratto(f, [[cx - 78, ch * 0.33], [cx + 170, ch * 0.33]], 16, OSSO, r);               // il fusto
    tratto(f, [[cx + 120, ch * 0.33], [cx + 120, ch * 0.33 + 60], [cx + 150, ch * 0.33 + 60], [cx + 150, ch * 0.33 + 35], [cx + 170, ch * 0.33 + 35], [cx + 170, ch * 0.33]], 12, OSSO, r);   // la mappa
    tratto(f, [[cx - 200, ch * 0.33 + 50], [cx - 215, ch * 0.33 + 140]], 4, OSSO, r);     // il cordino e il cartellino rosso
    f.save(); f.translate(cx - 215, ch * 0.33 + 200); f.rotate(0.12); f.fillStyle = ROSSO; f.shadowColor = ROSSO; f.shadowBlur = 12;
    f.beginPath(); f.moveTo(-45, -60); f.lineTo(45, -60); f.lineTo(45, 50); f.lineTo(0, 75); f.lineTo(-45, 50); f.closePath(); f.fill();
    f.shadowBlur = 0; f.fillStyle = OSSO; f.font = `900 64px Georgia, serif`; f.textAlign = 'center'; f.textBaseline = 'middle'; f.fillText('V', 0, 0); f.restore();
    titolo('RECEPTION', ch * 0.7, cw * 0.15, ROSSO);
    spray(f, 'si entra. non si esce.', cw / 2, ch * 0.8, cw * 0.06, OSSO, 11, { align: 'center', drips: 2 });
    // il cartellino «non disturbare» appeso (sull'anta di destra, vicino alla maniglia)
    f.save(); f.translate(cw * 0.6, ch * 0.42); f.rotate(-0.08); f.fillStyle = '#d9d2c0'; f.fillRect(-48, 0, 96, 190);
    f.fillStyle = NERO; f.beginPath(); f.arc(0, 26, 18, 0, 7); f.fill();
    f.fillStyle = ROSSO; f.font = '900 19px Arial Black, Arial, sans-serif'; f.textAlign = 'center'; f.fillText('NON', 0, 82); f.fillText('DISTUR-', 0, 108); f.fillText('BARE', 0, 134);
    f.fillStyle = 'rgba(0,0,0,.6)'; f.font = 'italic 14px Georgia, serif'; f.fillText('per favore', 0, 166); f.restore();
  } else if (id === 'illustrazioni') {
    schizzi(f, r, 14, ROSSO, cw * 0.05, ch * 0.05, cw * 0.95, ch * 0.6, 14);
    schizzi(f, r, 6, OSSO, cw * 0.1, ch * 0.1, cw * 0.9, ch * 0.6, 8);
    coniglio(f, cw * 0.55, ch * 0.36, cw * 0.33, OSSO, r, 9);
    tratto(f, [[cw * 0.1, ch * 0.62], [cw * 0.3, ch * 0.58], [cw * 0.5, ch * 0.63], [cw * 0.7, ch * 0.57], [cw * 0.9, ch * 0.61]], 14, ROSSO, r);
    titolo('ILLUSTRAZIONI', ch * 0.74, cw * 0.15, ROSSO);
    spray(f, 'anche i conigli hanno le ali', cw / 2, ch * 0.83, cw * 0.055, OSSO, 13, { align: 'center', drips: 3 });
  }
  return c;
}

/* la tela sul cavalletto: il coniglio con le ali, dipinto a pennello rosso */
export function dipinto() {
  const c = canvas(512, 640), f = c.getContext('2d'), r = rng(31);
  f.fillStyle = '#d9d2c0'; f.fillRect(0, 0, 512, 640);
  for (let i = 0; i < 2500; i++) { f.fillStyle = `rgba(90,70,50,${r() * 0.06})`; f.fillRect(r() * 512, r() * 640, 2, 2); }   // la trama
  f.fillStyle = 'rgba(160,20,10,.12)'; f.fillRect(30, 40, 452, 560);
  coniglio(f, 290, 330, 210, ROSSO, r, 14);
  schizzi(f, r, 6, ROSSO, 40, 60, 470, 600, 6);
  f.save(); f.font = 'italic 26px Georgia, serif'; f.fillStyle = '#3a0a06'; f.textAlign = 'right'; f.fillText('E.B.', 470, 610); f.restore();
  return c;
}

/* i fogli appesi accanto alle Illustrazioni: schizzi a matita su carta, col nastro */
export function foglio(k) {
  const c = canvas(256, 340), f = c.getContext('2d'), r = rng(100 + k);
  f.fillStyle = '#e6e0d0'; f.fillRect(0, 0, 256, 340);
  f.fillStyle = 'rgba(0,0,0,.05)'; for (let i = 0; i < 600; i++) f.fillRect(r() * 256, r() * 340, 1, 1);
  const matita = (pts, w = 2.2, col = 'rgba(40,36,34,.85)') => { f.strokeStyle = col; f.lineWidth = w; f.lineCap = 'round'; f.beginPath(); pts.forEach(([x, y], i) => (i ? f.lineTo(x + (r() - 0.5) * 2, y + (r() - 0.5) * 2) : f.moveTo(x, y))); f.stroke(); };
  if (k % 4 === 0) { for (let p = 0; p < 3; p++) matita(cerchio(128, 150, 70 + p * 3, 90 + p * 2, 30)); matita([[95, 130], [110, 125]]); matita([[145, 125], [160, 130]]); matita(cerchio(128, 190, 25, 10, 12, 0, Math.PI)); }   // un volto
  else if (k % 4 === 1) { coniglio(f, 140, 180, 85, 'rgba(40,36,34,.85)', r, 3); }
  else if (k % 4 === 2) { for (let i = 0; i < 9; i++) matita([[30 + i * 22, 300], [60 + i * 18, 60 + r() * 40]], 1.6); matita(cerchio(130, 90, 40, 40, 24), 2.5, 'rgba(170,20,10,.8)'); }   // un bosco e il sole rosso
  else { matita(cerchio(128, 170, 80, 80, 30)); matita(cerchio(128, 170, 30, 30, 20)); for (let a = 0; a < 16; a++) { const aa = a * Math.PI / 8; matita([[128 + Math.cos(aa) * 90, 170 + Math.sin(aa) * 90], [128 + Math.cos(aa) * 125, 170 + Math.sin(aa) * 125]], 1.8); } }   // il sole con l'occhio
  f.fillStyle = 'rgba(200,190,150,.75)'; f.save(); f.translate(128, 10); f.rotate((r() - 0.5) * 0.3); f.fillRect(-36, -12, 72, 24); f.restore();
  return c;
}

/* la scritta ON AIR della radio: neon rosso dentro la scatola */
export function onAir() {
  const c = canvas(512, 180), f = c.getContext('2d');
  f.fillStyle = '#1a0504'; f.fillRect(0, 0, 512, 180);
  f.font = '900 120px Arial Black, Arial, sans-serif'; f.textAlign = 'center'; f.textBaseline = 'middle';
  f.shadowColor = ROSSO_V; f.shadowBlur = 40; f.fillStyle = ROSSO_V; f.fillText('ON AIR', 256, 96); f.fillText('ON AIR', 256, 96);
  f.shadowBlur = 0; f.fillStyle = '#ffb4a6'; f.globalAlpha = 0.5; f.fillText('ON AIR', 256, 96);
  return c;
}

/* lo zerbino davanti a «Chi sono» */
export function zerbino() {
  const c = canvas(512, 256), f = c.getContext('2d'), r = rng(8);
  f.clearRect(0, 0, 512, 256);
  f.font = '900 78px Arial Black, Arial, sans-serif'; f.textAlign = 'center'; f.textBaseline = 'middle';
  f.fillStyle = 'rgba(200,190,170,.75)'; f.fillText('CHI SEI?', 256, 128);
  f.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 2500; i++) { f.fillStyle = `rgba(0,0,0,${r() * 0.8})`; f.fillRect(r() * 512, r() * 256, 3, 3); }   // consumato dalle scarpe
  return c;
}
