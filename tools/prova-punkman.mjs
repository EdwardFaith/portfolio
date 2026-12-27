/* controlla i labirinti di Punkman: tutto si raggiunge, niente vicoli ciechi, niente livelli uguali di fila */
import { labirinto, difficile, aspetto } from '../kaoss3d/punkman/labirinto.js';
let male = 0, prove = 0; const min = {}, max = {}, visti = new Set();
for (let p = 1; p <= 60; p++) for (let n = 1, prima = null; n <= 12; n++) {
  const a = aspetto(p * 7919, n), L = labirinto(a.seme, difficile(n).N), d = L.campo(...L.partenza), k = [];
  if (L.denti.concat(L.occhi).some(([x, y]) => d[y * L.N + x] < 0)) k.push('irraggiungibile');
  for (let y = 0; y < L.N; y++) for (let x = 0; x < L.N; x++) if (!L.g[y][x] && L.vicini(x, y).length < 2) k.push('vicolo ' + x + ',' + y);
  if (new Set(L.occhi.map(String)).size < 4) k.push('occhi doppi');
  if (d[L.tana[1] * L.N + L.tana[0]] < 5) k.push('parte vicino alla tana');
  if (prima && prima.muro === a.muro) k.push('muro uguale'); prima = a; visti.add(L.g.join('|'));
  min[L.N] = Math.min(min[L.N] ?? 1e9, L.denti.length); max[L.N] = Math.max(max[L.N] ?? 0, L.denti.length);
  prove++; if (k.length) { male++; if (male < 6) console.log('partita', p, 'livello', n, k.slice(0, 4)); }
}
console.log(prove, 'livelli,', male, 'sbagliati,', visti.size, 'diversi. denti:', min, max); process.exit(male ? 1 : 0);
