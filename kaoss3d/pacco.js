/* =========================================================
   IL PACCHETTO — tutto il sito 3D scaricato in una volta, poi non si aspetta piu'.
   L'elenco sta in kaoss3d/pacco.json (lo fa tools/pacco.mjs: ogni file col suo peso
   e la sua impronta), uno per i computer e uno per i telefoni. I file finiscono nella
   scatola 'eb-pacco' del browser, e da li' li da' memoria.js.
     info()        quanti byte mancano
     scarica(fn)   scarica quello che manca; fn(quota 0..1, byte, totale). Sono centinaia di file piccoli: trenta alla volta (il
                   server li manda tutti insieme sulla stessa linea; sei alla volta si perdeva piu' tempo a chiederli che a prenderli).
                   Quelli che il browser ha gia' preso per la piazza (scatola 'eb-memoria-1') si copiano, non si riscaricano
     dopo()        le canzoni e i video: arrivano alla fine, in silenzio, mentre giri
     controlla()   all'apertura: se il sito e' cambiato butta i file vecchi (e li riprende dopo)
     cancella()    libera lo spazio
   Chi l'ha scaricato: localStorage 'kaoss/pacco' = 'si' ('no': non lo vuole, niente: non gliel'hanno chiesto).
   ========================================================= */
const SCATOLA = 'eb-pacco', INDICE = 'kaoss3d/pacco-indice.json', qui = u => new URL(u, document.baseURI).href;
const leggi = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, scrivi = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* niente */ } };
export const scelta = () => leggi('kaoss/pacco'), rifiuta = () => scrivi('kaoss/pacco', 'no');
export const possibile = () => typeof caches !== 'undefined' && window.isSecureContext;
let elenco = null, tipo = 'desktop', fermo = null;
export const perChi = t => { tipo = t; };
/* memoria.js deve rileggere cosa c'e' nella scatola: anche se e' appena nata e non governa ancora questa pagina */
const avvisa = () => { try { navigator.serviceWorker?.ready.then(r => r.active && r.active.postMessage('pacco')).catch(() => { }); } catch (e) { /* niente */ } };
async function lista() { if (!elenco) { const r = await fetch(qui('kaoss3d/pacco.json'), { cache: 'no-cache' }); if (!r.ok) throw new Error('pacco.json ' + r.status); elenco = await r.json(); } return [...elenco.comune, ...elenco[tipo]]; }
const mia = async () => { try { return await caches.has('eb-memoria-1') ? await caches.open('eb-memoria-1') : null; } catch (e) { return null; } };
const prendi = async (u, M) => { if (M && /\?v=[\w.]+$/.test(u)) { const s = await M.match(qui(u)); if (s && s.ok) return s; } const r = await fetch(qui(u), { cache: 'no-cache' }); if (!r.ok) throw new Error(r.status); return r; };
const indice = async c => { try { const r = await c.match(qui(INDICE)); return r ? await r.json() : {}; } catch (e) { return {}; } }, salvaIndice = (c, I) => c.put(qui(INDICE), new Response(JSON.stringify(I), { headers: { 'content-type': 'application/json' } }));
export async function info() { const L = await lista(), c = await caches.open(SCATOLA), I = await indice(c), manca = L.filter(([u, , h]) => I[u] !== h); return { totale: L.reduce((s, f) => s + f[1], 0), manca: manca.reduce((s, f) => s + f[1], 0), file: manca.length }; }
export async function scarica(avanza = () => { }) {
  if (fermo) return fermo.lavoro; const F = fermo = { via: false, lavoro: null };
  F.lavoro = (async () => {
    try { if ('serviceWorker' in navigator) navigator.serviceWorker.register(qui('memoria.js')).catch(() => { }); } catch (e) { /* senza, i file restano nella scatola per la visita dopo */ }
    try { navigator.storage?.persist?.().catch(() => { }); } catch (e) { /* niente */ }
    const L = await lista(), c = await caches.open(SCATOLA), I = await indice(c), MEM = await mia(); avvisa(); const tutto = L.reduce((s, f) => s + f[1], 0) || 1; let fatto = 0; const coda = [];
    for (const f of L) if (I[f[0]] === f[2]) fatto += f[1]; else coda.push(f); avanza(fatto / tutto, fatto, tutto); let persi = 0, n = 0;
    const GRANDE = 400000, grossi = coda.filter(f => f[1] >= GRANDE), piccoli = coda.filter(f => f[1] < GRANDE);
    const uno = Q => async () => { while (Q.length && !F.via) { const [u, b, h] = Q.shift(); let ok = false; for (let g = 0; g < 3 && !ok && !F.via; g++) { try { await c.put(qui(u), await prendi(u, MEM)); ok = true; } catch (e) { if (e && e.name === 'QuotaExceededError') { F.via = 'spazio'; break; } await new Promise(q => setTimeout(q, 500 * (g + 1) ** 2)); } } if (ok) { I[u] = h; fatto += b; if (++n % 40 === 0) await salvaIndice(c, I).catch(() => { }); } else persi++; avanza(fatto / tutto, fatto, tutto); } };
    await Promise.all([...Array.from({ length: 4 }, uno(grossi)), ...Array.from({ length: 26 }, uno(piccoli))]); await salvaIndice(c, I).catch(() => { }); avvisa();
    const bene = !F.via && persi <= L.length * .02; if (bene) { scrivi('kaoss/pacco', 'si'); scrivi('kaoss/pacco-v', elenco.v); setTimeout(dopo, 15000); } return { bene, persi, spazio: F.via === 'spazio' };
  })();
  try { return await F.lavoro; } finally { fermo = null; }
}
let dopoVia = false;
export async function dopo() {
  if (dopoVia || fermo || scelta() !== 'si') return; dopoVia = true;
  try { await lista(); const c = await caches.open(SCATOLA), I = await indice(c); for (const [u, , h] of elenco.dopo || []) { if (I[u] === h) continue; if (scelta() !== 'si') break; try { await c.put(qui(u), await prendi(u, null)); const J = await indice(c); J[u] = h; await salvaIndice(c, J); } catch (e) { if (e && e.name === 'QuotaExceededError') break; } } avvisa(); } catch (e) { /* alla prossima visita */ } finally { dopoVia = false; }
}
export const ferma = () => { if (fermo) fermo.via = true; };
/* da chiamare prima di caricare le immagini: una richiesta di pochi byte dice se il sito e' cambiato */
export async function controlla() {
  if (scelta() !== 'si' || !possibile()) return false; const attesa = new Promise(r => setTimeout(() => r(null), 2500));
  const lavoro = (async () => {
    if (!await caches.has(SCATOLA)) { scrivi('kaoss/pacco', null); return true; }   // il browser l'ha buttato via: si torna come prima, e il fattorino lo richiede
    const v = (await (await fetch(qui('kaoss3d/pacco-v.txt'), { cache: 'no-cache' })).text()).trim(); if (!v || v === leggi('kaoss/pacco-v')) { setTimeout(dopo, 30000); return false; }
    const L = await lista(), M = new Map([...L, ...elenco.dopo || []].map(f => [f[0], f[2]])), c = await caches.open(SCATOLA), I = await indice(c); for (const u of Object.keys(I)) if (M.get(u) !== I[u]) { await c.delete(qui(u)); delete I[u]; } await salvaIndice(c, I); avvisa();
    setTimeout(() => scarica().catch(() => { }), 9000); return true;   // i nuovi arrivano con calma, mentre giri
  })().catch(() => false);
  return Promise.race([lavoro, attesa]);
}
export async function cancella() { ferma(); try { await caches.delete(SCATOLA); } catch (e) { /* niente */ } avvisa(); scrivi('kaoss/pacco', 'no'); scrivi('kaoss/pacco-v', null); }
