/* LA MEMORIA (service worker, lo registra peso.js): tiene sul computer solo i file che non cambiano mai con lo stesso
   indirizzo — quelli con ?v=numero e le librerie in vendor/. Le pagine e tutto il resto passano sempre dalla rete:
   quando si pubblica, si vede subito. Alzando ?v= arriva il file nuovo e quello vecchio si butta.
   IL PACCHETTO (kaoss3d/pacco.js, lo offre il fattorino in piazza) e' una scatola a parte, 'eb-pacco': dentro ci sono tutte
   le cose del sito 3D, anche le immagini senza ?v=. Se c'e' si guarda prima li'. La tiene in ordine pacco.js: a ogni
   pubblicazione toglie quello che e' cambiato, prima che la pagina lo usi. */
const NOME = 'eb-memoria-1', PACCO = 'eb-pacco';
let cePacco = null;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('eb-memoria') && n !== NOME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'pacco') cePacco = null; });
async function dalPacco(r) { if (cePacco === null) cePacco = await caches.has(PACCO); return cePacco ? (await caches.open(PACCO)).match(r, { ignoreVary: true }) : undefined; }
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range') || r.mode === 'navigate' || r.cache === 'no-cache' || r.cache === 'reload' || r.cache === 'no-store') return;
  if (/\.(html?|mp4|webm|mp3|m4a|ogg)$/i.test(u.pathname)) return;
  const fisso = /^\?v=[\w.]+$/.test(u.search) || (u.pathname.includes('/vendor/') && !u.search);
  if (!fisso && !(u.pathname.includes('/kaoss3d/') && /\.(webp|jpe?g|png|glb|bin)$/i.test(u.pathname))) return;
  e.respondWith((async () => {
    const p = await dalPacco(r).catch(() => undefined); if (p) return p;
    if (!fisso) return fetch(r);
    const c = await caches.open(NOME), s = await c.match(r); if (s) return s;
    const n = await fetch(r);
    if (n.ok && n.status === 200) { const copia = n.clone(); e.waitUntil((async () => { try { for (const k of await c.keys(r, { ignoreSearch: true })) if (k.url !== r.url) await c.delete(k); await c.put(r, copia); } catch (x) { /* spazio finito: pazienza */ } })()); }
    return n;
  })());
});
