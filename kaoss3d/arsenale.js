/* =========================================================
   L'ARSENALE — quali armi sono tue, e DOVE.
   Ogni arma resta nel gioco dove l'hai presa: quelle di Lucidus in Lucidus, quelle
   del mondo fuori (le memorie del cosmo) nel mondo fuori. Non si portano da uno
   all'altro, ne' nelle altre stanze. Solo L'OCCHIO viene con te dappertutto.
   Nel resto del museo ci sono le tre di sempre (SUBITO), piu' l'occhio se l'hai vinto.
   Quelle comprate: Lucidus partita per partita (gioco2.js), fuori nel salvataggio
   della citta' (partita.js, D.armi). Le tre SEGRETE si vincono e restano:
     balestra      Lucidus: supera la seconda ondata
     lanciafiamme  il mondo fuori: prendi due ripetitori
     occhio        il mondo fuori: prendi la prima antenna. SOLO cosi': chi l'aveva
                   avuta nel fanciullo (com'era prima) la rivince li'
   Si ricordano nel browser (localStorage 'kaoss/arsenale').
   ========================================================= */
const K = 'kaoss/arsenale';
export const SUBITO = ['pistola', 'mitra', 'fucile'];
export const SEGRETE = {
  balestra: { nome: 'la balestra', testo: 'i due archi sono orecchie. il dardo trapassa quattro corpi e resta nel muro', come: 'lucidus · supera la seconda ondata' },
  lanciafiamme: { nome: 'il lanciafiamme', testo: 'tieni premuto. da vicino non resta niente', come: 'il mondo fuori · prendi due ripetitori' },
  occhio: { nome: 'l\'occhio', testo: 'finché non spari guarda te. poi si gira', come: 'il mondo fuori · prendi la prima antenna' }
};
let prese; try { prese = new Set(JSON.parse(localStorage.getItem(K) || '[]')); } catch (e) { prese = new Set(); }
for (const a of SUBITO) prese.add(a);
/* l'occhio: conta l'antenna. Vinto una volta ('kaoss/occhio'), resta anche se la citta' ricomincia da capo */
const CITTA = 'kaoss/notte04b', VINTO = 'kaoss/occhio', antenne = () => { try { return (JSON.parse(localStorage.getItem(CITTA)).nodi || []).some(Boolean); } catch (e) { return false; } }, vinto = () => { try { return localStorage.getItem(VINTO) === '1'; } catch (e) { return false; } };
if (vinto() || antenne()) { prese.add('occhio'); try { localStorage.setItem(VINTO, '1'); } catch (e) { /* niente */ } } else if (prese.delete('occhio')) { try { localStorage.setItem(K, JSON.stringify([...prese])); } catch (e) { /* niente */ } }
/* dove si usa ogni segreta; l'occhio non ha casa: e' ovunque */
export const CASA = { balestra: 'gioco2', lanciafiamme: 'fuori' };
export const tua = (a, dove = 'museo') => SUBITO.includes(a) || !!SEGRETE[a] && prese.has(a) && (a === 'occhio' || CASA[a] === dove);
export const tue = () => [...prese];
/* torna true se e' nuova. cartello: si vede in grande (le segrete), senno' si segna e basta */
export function sblocca(a, cartello = !!SEGRETE[a]) {
  if (prese.has(a)) return false; prese.add(a); if (a === 'occhio') try { localStorage.setItem(VINTO, '1'); } catch (e) { /* niente */ } try { localStorage.setItem(K, JSON.stringify([...prese])); } catch (e) { }
  if (cartello && SEGRETE[a]) {
    const d = document.createElement('div'); d.setAttribute('role', 'status'); d.style.cssText = 'position:fixed;left:50%;top:24%;transform:translate(-50%,14px);z-index:30;pointer-events:none;text-align:center;opacity:0;transition:opacity .5s,transform .7s cubic-bezier(.2,.8,.2,1);font-family:Consolas,monospace;color:#e8e0cc;width:min(88vw,460px);padding:18px 22px 20px;background:rgba(6,4,5,.82);border-top:1px solid #c4211c;border-bottom:1px solid #c4211c';
    d.innerHTML = `<div style="font-size:11px;letter-spacing:.34em;color:#e2473f">ARMA NUOVA</div><div style="font:italic 400 clamp(28px,6vw,42px)/1.15 Georgia,serif;margin:8px 0 6px">${SEGRETE[a].nome}</div><div style="font-size:13px;line-height:1.5;opacity:.85">${SEGRETE[a].testo}</div><div style="font-size:12px;opacity:.6;margin-top:8px">${{ occhio: 'da adesso è tua, e viene con te dappertutto', balestra: 'da adesso è tua, ogni volta che torni in lucidus', lanciafiamme: 'da adesso è tua, ogni volta che torni nel mondo fuori' }[a]}</div>`;
    document.body.appendChild(d); requestAnimationFrame(() => requestAnimationFrame(() => { d.style.opacity = 1; d.style.transform = 'translate(-50%,0)'; })); setTimeout(() => { d.style.opacity = 0; setTimeout(() => d.remove(), 600); }, 5200);
  }
  return true;
}
