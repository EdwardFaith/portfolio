/* Toglie i triangoli che non si vedono da un file .bin della stanza del fanciullo (arredi.bin), senza rifarlo in Blender.
   Serve meshoptimizer (npm i meshoptimizer in una cartella qualsiasi):
     node tools/fanciullo-forgia/alleggerisci.mjs <cartella con node_modules> kaoss3d/stanze/arredi.bin <uscita.bin> letto=.25 casetta=.5 …
   nome=quanto ne resta. Il formato e' quello che legge forme() in stanze/rovina.js. */
import fs from 'node:fs'; import zlib from 'node:zlib'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const [dove, entra, esce, ...q] = process.argv.slice(2), QUANTO = Object.fromEntries(q.map(s => s.split('=').map((x, i) => i ? +x : x)));
const base = path.resolve(dove, 'node_modules/meshoptimizer'), { MeshoptSimplifier: S, MeshoptEncoder: E } = await import(pathToFileURL(path.join(base, JSON.parse(fs.readFileSync(path.join(base, 'package.json'))).module || 'index.js')).href); await S.ready; await E.ready;
const b = fs.readFileSync(entra), h = b.readUInt32LE(0), testa = JSON.parse(b.subarray(4, 4 + h).toString()), B = zlib.inflateSync(b.subarray(4 + h)); let o = 0;
const leggi = (n, k) => Array.from({ length: k }, () => { const a = new Uint16Array(n); let v = 0; for (let i = 0; i < n; i++) { const d = B[o + i] | B[o + n + i] << 8; v += (d >>> 1) ^ -(d & 1); a[i] = v; } o += n * 2; return a; });
const fuori = [], piani = [], scrivi = a => { const n = a.length, r = Buffer.alloc(n * 2); let v = 0; for (let i = 0; i < n; i++) { let d = a[i] - v; v = a[i]; if (d > 32767) d -= 65536; if (d < -32768) d += 65536; d = ((d << 1) ^ (d >> 31)) & 65535; r[i] = d & 255; r[n + i] = d >> 8; } piani.push(r); };
let t0 = 0, t1 = 0;
for (const k of testa) {
  const A = leggi(k.n, 7), I3 = leggi(k.i / 3, 3), I = new Uint32Array(k.i); for (let i = 0; i < k.i / 3; i++) for (let j = 0; j < 3; j++) I[i * 3 + j] = I3[j][i];
  const P = new Float32Array(k.n * 3), Q = new Float32Array(k.n * 4), M = A[4]; for (let i = 0; i < k.n; i++) { for (let j = 0; j < 3; j++) P[i * 3 + j] = A[j][i] / 16383 * k.gr; let x = (A[5][i] - 63) / 63, y = (A[6][i] - 63) / 63; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const u = x; x = (1 - Math.abs(y)) * (u < 0 ? -1 : 1); y = (1 - Math.abs(u)) * (y < 0 ? -1 : 1); } const l = Math.hypot(x, y, z) || 1; Q.set([x / l, y / l, z / l, A[3][i] / 15], i * 4); }
  const per = new Map(); for (let i = 0; i < I.length; i += 3) { const m = M[I[i]]; if (!per.has(m)) per.set(m, []); per.get(m).push(I[i], I[i + 1], I[i + 2]); }
  const kq = QUANTO[k.nome] ?? 1; let J = []; for (const [, L] of per) { const T = Uint32Array.from(L); if (kq >= 1 || L.length < 60) { J.push(...T); continue; } const [r] = S.simplifyWithAttributes(T, P, 3, Q, 4, [.35, .35, .35, .15], null, Math.max(12, Math.floor(L.length * kq / 3) * 3), .02, []); J.push(...r); }
  J = Uint32Array.from(J); const [mappa, n] = E.reorderMesh(J, true, true), ord = new Uint32Array(n); for (let i = 0; i < mappa.length; i++) if (mappa[i] !== 0xffffffff) ord[mappa[i]] = i;
  t0 += k.i / 3; t1 += J.length / 3; console.log(k.nome.padEnd(12), k.i / 3, '→', J.length / 3); fuori.push({ ...k, n, i: J.length }); for (const a of A) scrivi(Uint16Array.from(ord, i => a[i])); for (let j = 0; j < 3; j++) scrivi(Uint16Array.from({ length: J.length / 3 }, (_, i) => J[i * 3 + j]));
}
const H = Buffer.from(JSON.stringify(fuori)), L = Buffer.alloc(4); L.writeUInt32LE(H.length); const out = Buffer.concat([L, H, zlib.deflateSync(Buffer.concat(piani), { level: 9 })]); fs.writeFileSync(esce, out); console.log('triangoli', t0, '→', t1, '·', (b.length / 1024) | 0, 'KB →', (out.length / 1024) | 0, 'KB');
