/* LA MEMORIA (service worker, lo registra peso.js): tiene sul computer solo i file che non cambiano mai con lo stesso
   indirizzo — quelli con ?v=numero e le librerie in vendor/. Le pagine e tutto il resto passano sempre dalla rete:
   quando si pubblica, si vede subito. Alzando ?v= arriva il file nuovo e quello vecchio si butta. */
const NOME = 'eb-memoria-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('eb-memoria') && n !== NOME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range') || r.mode === 'navigate') return;
  if (/\.(html?|mp4|webm|mp3|m4a|ogg)$/i.test(u.pathname)) return;
  if (!/^\?v=[\w.]+$/.test(u.search) && !(u.pathname.includes('/vendor/') && !u.search)) return;
  e.respondWith((async () => {
    const c = await caches.open(NOME), s = await c.match(r); if (s) return s;
    const n = await fetch(r);
    if (n.ok && n.status === 200) { const copia = n.clone(); e.waitUntil((async () => { try { for (const k of await c.keys(r, { ignoreSearch: true })) if (k.url !== r.url) await c.delete(k); await c.put(r, copia); } catch (x) { /* spazio finito: pazienza */ } })()); }
    return n;
  })());
});
