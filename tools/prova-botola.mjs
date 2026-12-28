/* La discesa sotto la botola (museo/botola.js), senza browser: un giocatore finto
   che guarda il prossimo varco e ci va. Il piano 6 (il ragno sei tu) si prova anche con un giocatore lento e impreciso: deve finire in pochi secondi.
   Dice se ogni piano si puo' finire, e che a mani ferme non si va avanti
   (preso da solo, un piano puo' riuscire per caso una volta su quattro al massimo).
   node tools/prova-botola.mjs [quante discese] */
import fs from 'fs'; import vm from 'vm';
const el = () => ({ style: {}, classList: { add() {}, remove() {} }, addEventListener() {}, appendChild() {} }), N = +process.argv[2] || 30;
const g = { document: { createElement: el, body: el() }, localStorage: { getItem: () => null, setItem() {} }, Math, Date, JSON, setTimeout() {}, console }; g.window = g; vm.createContext(g);
vm.runInContext(fs.readFileSync(new URL('../museo/botola.js', import.meta.url), 'utf8'), g); const B = g.MUSEO.BOTOLA, W = 380;
function gioca(p, seme, molle) {
  B.exit(); B.enter(); let S = B.stato(); S.seme = seme; B.vai(p); S = B.stato(); S.vite = 3; let t = 0; const dt = 1 / 60;
  while (t < 90 && S.p === p && !S.morto && !S.fine) {
    t += dt; let meta = S.x, k = {}; const pr = S.livello.o.filter(o => o.y > S.y - 70 && !(o.t === 'o')).slice(0, 3), o = pr[0];
    if (p === 5) { meta = S.px; k.g = true; const v = S.livello.o.find(o => o.y > S.y - 40); if (v && v.y - S.y < 330) meta = Math.max(v.c - v.g / 2 + 40, Math.min(v.c + v.g / 2 - 40, S.px)); }
    else if (o) {
      const d = o.y - S.y;
      if (o.t === 'm' || o.t === 'w' || o.t === 'b') { meta = B.centro(o, S.t + Math.max(0, d) / 450); if (o.t === 'b' && d > 40 && d < 260) { const buono = a => B.apre(o, S.t + a) > .55, v = 430; if (!buono((d - 60) / v) || !buono((d + 70) / v)) k.u = true; else k.g = true; } if (o.t !== 'b' && Math.abs(meta - S.x) > 130 && d < 230 && d > 40) k.u = true; if (d < -8 && pr[1]) meta = S.x; }
      else if (o.t === 'h') { const c = pr.filter(q => q.t === 'h' && Math.abs(q.y - o.y) < 40); let a = -W, b = W; c.forEach(q => { if (q.l < 0) a = Math.max(a, -W + q.a); else b = Math.min(b, W - q.a); }); meta = (a + b) / 2; }
      else if (o.t === 'k') { const q = pr.filter(q => q.t === 'k' && q.y - S.y < 300); let best = -1; for (let x = -340; x <= 340; x += 34) { let m = 1e9; q.forEach(z => { const tt = S.t + Math.max(0, z.y - S.y) / 440; m = Math.min(m, Math.abs(z.x + Math.sin(tt * z.w + z.f) * z.am - x)); }); const v = Math.min(m, 170) - Math.abs(x - S.x) * .12; if (v > best) { best = v; meta = x; } } }
    }
    const e = meta - S.x - S.vx * .13; if (Math.abs(e) > 16) k[e > 0 ? 'r' : 'l'] = true; const oc = S.livello.o.find(o => o.t === 'o' && (o.st === 2 || o.st === 1 && o.q > .8)); if (oc) k = {}; if (molle) k = {};
    if (!k.u && p < 5 && S.y - S.ry < 420) k.g = true; if (oc) k = {}; B.tasti(k); B.update(dt); S = B.stato();
  }
  return { ok: S.p > p || S.fine > 0, t, vite: S.vite, denti: S.denti, perche: S.perche };
}
let male = 0; for (let p = 0; p < 6; p++) { let ok = 0, t = 0, v = 0, d = 0, m = 0; const per = {}; for (let i = 0; i < N; i++) { const r = gioca(p, 100 + i * 37); if (r.ok) { ok++; t += r.t; v += r.vite; d += r.denti; } else per[r.perche || 'tempo'] = (per[r.perche || 'tempo'] || 0) + 1; if (gioca(p, 100 + i * 37, true).ok) m++; } console.log(`piano ${p + 1}: finiti ${ok}/${N}, ${(t / ok).toFixed(0)} s, vite rimaste ${(v / ok).toFixed(1)}, denti ${(d / ok).toFixed(0)} | senza toccare niente ${m}/${N}`, per); if (ok < N * .7 || m > N * .25) male++; }
/* l'inversione, giocata male: guarda ogni 0,35 s, sbaglia mira fino a 90, non scende mai apposta */
{ let ok = 0, tt = [], rr = []; for (let i = 0; i < N; i++) { B.exit(); B.enter(); let S = B.stato(); S.seme = 900 + i * 13; B.vai(5); S = B.stato(); let t = 0, ro = 0, kk = {}, w = 0, e = 0; while (t < 60 && !S.fine) { t += 1 / 60; if ((w -= 1 / 60) < 0) { w = .35; e = (Math.sin(i * 7 + t * 5)) * 90; const d = S.px + e - S.x; kk = Math.abs(d) < 40 ? {} : { [d > 0 ? 'r' : 'l']: true }; } B.tasti({ ...kk }); B.update(1 / 60); S = B.stato(); if (S.sopra) ro += 1 / 60; } if (S.fine) ok++; tt.push(t); rr.push(ro); } tt.sort((a, b) => a - b); const m = tt.reduce((a, b) => a + b) / N; console.log(`inversione, giocatore scarso: presi ${ok}/${N}, in media ${m.toFixed(1)} s (il peggiore ${tt[N - 1].toFixed(1)}), filo rosso ${(rr.reduce((a, b) => a + b) / N).toFixed(1)} s`); if (ok < N || m > 12) male++; }
console.log(male ? 'DA RIVEDERE' : 'TUTTO BENE'); process.exit(male ? 1 : 0);
