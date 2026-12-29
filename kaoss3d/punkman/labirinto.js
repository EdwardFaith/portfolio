/* =========================================================
   PUNKMAN — I LABIRINTI. Un livello nasce da un numero: stesso
   numero, stesso labirinto. Qui niente 3D: solo la pianta.
   Celle dispari = incroci. Lo scavo e' a caso, poi si aprono i
   vicoli ciechi e si specchia (a meta', a quarti o girato), come
   nel Pac-Man vero. Al centro la tana, ai lati i due tunnel.
   Prova: node tools/prova-punkman.mjs
   ========================================================= */
export const dado = s => { let a = s >>> 0; return () => { a = a + 0x6d2b79f5 >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];

/* quanto e' difficile il livello n (da 1) */
export function difficile(n) {
  return {
    N: Math.min(23, 15 + 2 * Math.floor((n - 1) / 2)), nemici: Math.min(7, 3 + Math.floor(n / 2)),
    corsa: Math.min(4.15, 2.9 + n * .13), furia: Math.max(5, 11.5 - n * .6), tregua: Math.max(2.5, 7 - n * .4)
  };
}

export function labirinto(seme, N) {
  const r = dado(seme), M = N >> 1, g = Array.from({ length: N }, () => new Uint8Array(N).fill(1));
  const modo = ['specchio', 'quarti', 'girato'][r() * 3 | 0], storto = r();   // storto: corridoi lunghi o a zig zag
  // lo scavo, su tutte le celle dispari
  const pila = [[1, 1, 0]]; g[1][1] = 0;
  while (pila.length) {
    const [x, y, d0] = pila[pila.length - 1], L = [];
    DIR.forEach(([a, b], d) => { const X = x + a * 2, Y = y + b * 2; if (X > 0 && Y > 0 && X < N - 1 && Y < N - 1 && g[Y][X]) L.push(d); });
    if (!L.length) { pila.pop(); continue; }
    const d = L.includes(d0) && r() < storto * .8 ? d0 : L[r() * L.length | 0], [a, b] = DIR[d]; g[y + b][x + a] = g[y + b * 2][x + a * 2] = 0; pila.push([x + a * 2, y + b * 2, d]);
  }
  // la simmetria
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (modo === 'specchio' && x > M) g[y][x] = g[y][N - 1 - x];
    if (modo === 'quarti' && (x > M || y > M)) g[y][x] = g[Math.min(y, N - 1 - y)][Math.min(x, N - 1 - x)];
    if (modo === 'girato' && (y > M || y === M && x > M)) g[y][x] = g[N - 1 - y][N - 1 - x];
  }
  // la tana al centro, con intorno un anello; i due tunnel sulla riga dispari piu' vicina alla meta'
  const c = M % 2 ? M : M - 1, T = c;
  for (let y = c - 2; y <= c + 2; y++) for (let x = M - 2; x <= M + 2; x++) g[y][x] = 0;
  for (const x of [0, 1, N - 2, N - 1]) g[T][x] = 0;
  const libero = (x, y) => y >= 0 && y < N && (x < 0 || x >= N ? y === T : !g[y][x]);
  const vicini = (x, y) => { const L = []; for (const [a, b] of DIR) { let X = x + a; const Y = y + b; if (!libero(X, Y)) continue; X = (X + N) % N; L.push([X, Y]); } return L; };
  // le isole si uniscono: si butta giu' il muro fra due parti
  const tinta = () => { const q = Array.from({ length: N }, () => new Int16Array(N)); let k = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!g[y][x] && !q[y][x]) { const F = [[x, y]]; q[y][x] = ++k; while (F.length) { const [a, b] = F.pop(); for (const [X, Y] of vicini(a, b)) if (!q[Y][X]) { q[Y][X] = k; F.push([X, Y]); } } } return [k, q]; };
  for (let giro = 0; giro < 60; giro++) {
    const [k, q] = tinta(); if (k < 2) break; const L = [];
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) if (g[y][x]) { if (q[y][x - 1] && q[y][x + 1] && q[y][x - 1] !== q[y][x + 1] || q[y - 1][x] && q[y + 1][x] && q[y - 1][x] !== q[y + 1][x]) L.push([x, y]); }
    if (!L.length) break; const [x, y] = L[r() * L.length | 0]; g[y][x] = 0;
  }
  // niente vicoli ciechi: si apre una parete, meglio se di la' c'e' un corridoio
  for (let giro = 0; giro < 8; giro++) {
    let n = 0;
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      if (g[y][x] || vicini(x, y).length > 1) continue; n++;
      const L = DIR.filter(([a, b]) => { const X = x + a, Y = y + b; return X > 0 && Y > 0 && X < N - 1 && Y < N - 1 && g[Y][X]; }), B = L.filter(([a, b]) => { const X = x + 2 * a, Y = y + 2 * b; return X > 0 && Y > 0 && X < N - 1 && Y < N - 1 && !g[Y][X]; }), S = B.length ? B : L;
      const [a, b] = S[r() * S.length | 0]; g[y + b][x + a] = 0;
    }
    if (!n) break;
  }
  // distanze a piedi da una cella
  const campo = (x0, y0) => { const d = new Int16Array(N * N).fill(-1), F = [[x0, y0]]; d[y0 * N + x0] = 0; for (let i = 0; i < F.length; i++) { const [x, y] = F[i]; for (const [X, Y] of vicini(x, y)) if (d[Y * N + X] < 0) { d[Y * N + X] = d[y * N + x] + 1; F.push([X, Y]); } } return d; };
  // si parte in basso, dove si e' piu' lontani dalla tana
  const daTana = campo(M, c); let partenza = [1, N - 2], best = -1;
  for (let x = 1; x < N - 1; x++) if (!g[N - 2][x]) { const k = daTana[(N - 2) * N + x] - Math.abs(x - M) * 2.2; if (k > best) { best = k; partenza = [x, N - 2]; } }
  // gli occhi grandi: il posto libero piu' vicino a ognuno dei quattro angoli
  const occhi = []; for (const [X, Y] of [[1, 1], [N - 2, 1], [1, N - 2], [N - 2, N - 2]]) { let m = null, bd = 1e9; for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const k = Math.abs(x - X) + Math.abs(y - Y); if (!g[y][x] && k < bd && !(x === partenza[0] && y === partenza[1])) { bd = k; m = [x, y]; } } occhi.push(m); }
  const nellaTana = (x, y) => Math.abs(x - M) < 2 && Math.abs(y - c) < 2, denti = [];
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) if (!g[y][x] && !nellaTana(x, y) && !occhi.some(o => o[0] === x && o[1] === y) && !(x === partenza[0] && y === partenza[1])) denti.push([x, y]);
  return { N, g, modo, tana: [M, c], tunnel: T, libero, vicini, campo, partenza, occhi, denti, nellaTana };
}

/* L'ASPETTO: colori, muri, pavimento, cielo e nome. Mai due livelli di fila uguali */
export const MURI = ['mattoni', 'piastrelle', 'lamiera', 'carne', 'circuiti', 'cemento'];
export const TERRE = ['scacchi', 'grata', 'asfalto', 'denti'];
const A = { mattoni: ['Il vicolo', 'La cantina', 'Il muro'], piastrelle: ['Il bagno', 'Il macello', 'La piscina'], lamiera: ['Il garage', 'Il container', 'La fonderia'], carne: ['Lo stomaco', 'La gola', 'Il ventre'], circuiti: ['La scheda', 'Il server', 'Il cabinato'], cemento: ['Il bunker', 'Il sottopasso', 'Il parcheggio'] };
const B = ['senza sonno', 'dei denti', 'che guarda', 'in fiamme', 'di nessuno', 'della cresta', 'al neon', 'delle tre di notte', 'che mastica', 'fuori tempo', 'dei randagi', 'a tutto volume'];
/* i colori: coppie scelte, non a caso. [neon alto, neon basso, saturazione dei muri]. Il resto e' nero */
export const COLORI = [[.995, .53, .30], [.13, .90, .22], [.985, .10, .34], [.33, .80, .26], [.055, .56, .30], [.90, .47, .24], [.60, .98, .28], [.78, .15, .22], [.48, .02, .30]];
export function aspetto(partita, n) {
  const r = dado(partita ^ Math.imul(n, 0x9e3779b1)), giro = dado(partita), ordine = MURI.map(m => [giro(), m]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
  const muro = ordine[(n - 1) % 6], quale = ((giro() * 9 | 0) + (n - 1) * 4) % 9, pal = COLORI[quale];   // quattro passi su nove: due livelli vicini non si somigliano mai
  return { pal: quale /* la tavolozza: PAL in ottanta.js */, seme: r() * 4294967296 >>> 0, muro, terra: TERRE[r() * 4 | 0], tinta: pal[0], tinta2: pal[1], sat: pal[2], alto: 2.9 + r() * .7, striscia: r() * 3 | 0, spine: r() < .5, soffitto: r() < .22, nome: A[muro][r() * 3 | 0] + ' ' + B[r() * B.length | 0] };
}
