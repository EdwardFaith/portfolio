/* scrive un wav coi passi di ogni pavimento (camminata, poi corsa): node tools/prova-passi.mjs passi.wav */
import fs from 'node:fs'; import { calcola, SUPERFICI, falcata } from '../kaoss3d/passi.js';
const SR = 44100, T = [], buttalo = (d, t, v) => { const i0 = t * SR | 0; for (let i = 0; i < d.length; i++) T[i0 + i] = (T[i0 + i] || 0) + d[i] * v; }; let t = .3;
for (const n of Object.keys(SUPERFICI)) { const t0 = t; for (let i = 0; i < 5; i++) { buttalo(calcola(SR, n, i + 1, false), t, 1); t += falcata(1.5) / 1.5; } for (let i = 0; i < 6; i++) { buttalo(calcola(SR, n, i + 51, true), t, 1); t += falcata(5) / 5; } console.log(n.padEnd(11), t0.toFixed(2)); t += .5; }
const N = T.length + SR * .4 | 0, b = Buffer.alloc(44 + N * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + N * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(N * 2, 40);
for (let i = 0; i < N; i++) b.writeInt16LE(Math.max(-1, Math.min(1, T[i] || 0)) * 32767 | 0, 44 + i * 2); fs.writeFileSync(process.argv[2] || 'passi.wav', b);
