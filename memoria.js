/* LA MEMORIA (service worker, lo registra peso.js): tiene sul computer solo i file che non cambiano mai con lo stesso
   indirizzo — quelli con ?v=numero e le librerie in vendor/. Le pagine e tutto il resto passano sempre dalla rete:
   quando si pubblica, si vede subito. Alzando ?v= arriva il file nuovo e quello vecchio si butta.
   IL PACCHETTO (kaoss3d/pacco.js, lo offre il fattorino in piazza) e' una scatola a parte, 'eb-pacco': dentro ci sono tutte
   le cose del sito 3D, anche le immagini senza ?v=, le canzoni e i video. Quello che c'e' dentro si prende da li' e basta. La tiene
   in ordine pacco.js: a ogni pubblicazione toglie quello che e' cambiato, prima che la pagina lo usi. */
const NOME = 'eb-memoria-1', PACCO = 'eb-pacco';
let scatola = null;   // gli indirizzi che ci sono dentro (null: non si sa ancora)
const leggi = async () => { try { scatola = await caches.has(PACCO) ? new Set((await (await caches.open(PACCO)).keys()).map(k => k.url)) : new Set(); } catch (x) { scatola = new Set(); } };
let pronta = leggi();
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('eb-memoria') && n !== NOME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'pacco') e.waitUntil(pronta = leggi()); });
/* una cosa dalla scatola. I suoni e i video il lettore li chiede a pezzi (range): si taglia il pezzo */
async function daScatola(r) {
  const s = await (await caches.open(PACCO)).match(r.url, { ignoreVary: true }); if (!s) return fetch(r);
  const t = /^bytes=(\d*)-(\d*)$/.exec(r.headers.get('range') || ''); if (!t || !t[1] && !t[2]) return s;
  const b = await s.blob(), n = b.size, a = t[1] ? +t[1] : Math.max(0, n - t[2]), z = t[1] && t[2] ? Math.min(+t[2], n - 1) : n - 1;
  if (a > z) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${n}` } });
  return new Response(b.slice(a, z + 1), { status: 206, headers: { 'Content-Type': s.headers.get('content-type') || b.type, 'Content-Length': String(z - a + 1), 'Content-Range': `bytes ${a}-${z}/${n}`, 'Accept-Ranges': 'bytes' } });
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || r.mode === 'navigate' || r.cache === 'no-cache' || r.cache === 'reload' || r.cache === 'no-store') return;
  if (scatola && scatola.has(r.url)) { e.respondWith(daScatola(r).catch(() => fetch(r))); return; }
  if (r.headers.has('range') || /\.(html?|mp4|webm|mp3|mpeg|m4a|ogg)$/i.test(u.pathname)) return;
  const fisso = /^\?v=[\w.]+$/.test(u.search) || (u.pathname.includes('/vendor/') && !u.search);
  if (!fisso && (scatola || !/\/kaoss3d\/.*\.(webp|jpe?g|png|glb|bin)$/i.test(u.pathname))) return;
  e.respondWith((async () => {
    if (!scatola) { await pronta; if (scatola && scatola.has(r.url)) return daScatola(r).catch(() => fetch(r)); }
    if (!fisso) return fetch(r);
    const c = await caches.open(NOME), s = await c.match(r); if (s) return s;
    const n = await fetch(r);
    if (n.ok && n.status === 200) { const copia = n.clone(); e.waitUntil((async () => { try { for (const k of await c.keys(r, { ignoreSearch: true })) if (k.url !== r.url) await c.delete(k); await c.put(r, copia); } catch (x) { /* spazio finito: pazienza */ } })()); }
    return n;
  })());
});
