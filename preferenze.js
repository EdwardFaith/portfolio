/* ============================================================
   IL CONSENSO — uno solo per tutto il sito, con la faccia di liminal.exe.
   Si carica in <head>, prima di tutto il resto.

   Tre voci: youtube (schermi, cinema, copertine), telecomando (PeerJS, nel
   montatore), immagini (Picsum e Wikimedia). Finche' non si sceglie sono spente.
   La scelta sta in localStorage ('eb.consenso.v1') e vale sei mesi.

   La domanda e' una striscia piccola in basso: non ferma niente, il sito parte
   e si spiega come sempre. «approfondisci» apre la finestra con le tre voci.
   All'ingresso la mostra liminal/avvio.js insieme alla bocca; se si entra da
   un'altra pagina la mostra la pagina stessa.
     data-video      la pagina incorpora YouTube
     data-immagini   la pagina usa immagini da fuori
     (senza niente)  la pagina non chiama nessuno: non chiede da sola

   window.videoEsterni        i video YouTube sono accettati
   Consenso.si('telecomando') una voce e' accettata
   Consenso.chiedi()          mostra la striscia, se non si e' ancora scelto
   Consenso.apri()            apre la finestra con le voci
   evento 'consenso' su window: la scelta e' cambiata senza ricaricare (arriva dentro il clic:
     chi lo ascolta puo' far partire il suono, come fa liminal/avvio.js con la musica)
   ============================================================ */
(() => {
  const CHIAVE = 'eb.consenso.v1', DURATA = 183 * 864e5, VOCI = ['youtube', 'telecomando', 'immagini'];
  const io = document.currentScript, base = new URL('.', io.src);
  const video = io.hasAttribute('data-video'), figure = video || io.hasAttribute('data-immagini');
  const NIENTE = { youtube: false, telecomando: false, immagini: false };

  function leggi() {
    try {
      const v = JSON.parse(localStorage.getItem(CHIAVE));
      if (!v || !(Date.now() - v.quando < DURATA)) return null;
      return { youtube: v.youtube === true, telecomando: v.telecomando === true, immagini: v.immagini === true };
    } catch { return null; }
  }
  let scelta = leggi();
  const si = k => !!(scelta && scelta[k]);
  window.videoEsterni = si('youtube');
  const partito = { ...NIENTE, ...scelta };

  // quello che non e' stato accettato non parte nemmeno per sbaglio
  const senzaVideo = video && !si('youtube'), senzaFigure = figure && !si('immagini');
  if (senzaVideo || senzaFigure) {
    const img = ["'self'", 'blob:', 'data:'];
    if (si('youtube')) img.push('https://i.ytimg.com', 'https://img.youtube.com');
    if (si('immagini')) img.push('https://upload.wikimedia.org', 'https://commons.wikimedia.org', 'https://picsum.photos', 'https://fastly.picsum.photos');
    const meta = document.createElement('meta');
    meta.httpEquiv = 'Content-Security-Policy';
    meta.content = (senzaVideo ? "frame-src 'self' blob: data:; " : '') + 'img-src ' + img.join(' ');
    document.head.append(meta);
  }

  /* ---------- la finestra ---------- */
  const TESTI = {
    youtube: ['gli schermi', 'I video partono da YouTube, anche da soli e in loop. Google riceve il tuo indirizzo IP e può usare cookie.'],
    telecomando: ['il telecomando', 'Il montatore si comanda dal telefono. Computer e telefono si trovano tramite PeerJS, un servizio esterno.'],
    immagini: ['le immagini da fuori', 'Radio KaOsS live, Luce e Glitch Brain pescano figure da Picsum e Wikimedia, che ricevono il tuo indirizzo IP.']
  };
  const STILE = `
    *{box-sizing:border-box}
    .s0{position:fixed;z-index:2147483600;left:50%;bottom:calc(12px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:min(560px,calc(100vw - 20px));display:grid;grid-template-columns:1fr auto;gap:6px 14px;align-items:center;padding:10px 12px 10px 14px;background:rgba(8,6,6,.94);border:1px solid rgba(255,255,255,.14);border-left:2px solid #c4211c;color:#cfcac2;font:12px/1.45 Consolas,"Lucida Console",monospace;text-align:left;box-shadow:0 10px 30px rgba(0,0,0,.6);animation:sale .5s ease-out}
    .s0[hidden]{display:none}
    @keyframes sale{from{opacity:0;transform:translate(-50%,14px)}}
    .s0 p{margin:0}
    .s0 button{min-height:36px;padding:6px 14px;font-size:13px}
    .s0 .bb{display:grid;grid-template-columns:1fr 1fr;gap:8px}
    .s0 .piu{min-height:0;padding:0;border:0;background:none;font:inherit;letter-spacing:inherit;color:#e9b2ac;text-decoration:underline;text-underline-offset:3px}
    @media(max-width:480px){.s0{grid-template-columns:1fr}}
    @media(max-height:480px) and (min-width:600px){.s0{width:min(460px,50vw);font-size:11px;bottom:8px}}
    dialog{position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;border:0;padding:18px;overflow:auto;display:none;background:rgba(3,3,3,.94);color:#cfcac2;font:13px/1.6 Consolas,"Lucida Console",monospace;letter-spacing:.02em;text-align:left;text-transform:none;user-select:none;-webkit-user-select:none}
    dialog[open]{display:flex;animation:su .5s ease-out}
    dialog::before{content:"";position:fixed;inset:0;pointer-events:none;background:repeating-linear-gradient(to bottom,rgba(0,0,0,.28) 0 1px,transparent 1px 3px),radial-gradient(ellipse at center,transparent 45%,rgba(0,0,0,.75) 100%)}
    @keyframes su{from{opacity:0;filter:blur(6px)}}
    .f{position:relative;margin:auto;width:min(600px,100%);background:rgba(8,6,6,.96);border:1px solid rgba(255,255,255,.14);box-shadow:0 30px 80px #000,0 0 60px rgba(196,33,28,.10)}
    .t{display:flex;justify-content:space-between;gap:10px;padding:9px 16px;font-size:10px;letter-spacing:.24em;text-transform:uppercase;color:#9a948a;border-bottom:1px solid rgba(196,33,28,.5)}
    .t b{font-weight:400;color:#e0402f}
    .c{padding:22px 24px 20px}
    svg{display:block;width:54px;height:32px;margin:0 0 12px}
    .pal{transform-origin:27px 16px;animation:batte 5.5s infinite}
    @keyframes batte{0%,46%,50%,100%{transform:scaleY(1)}48%{transform:scaleY(.06)}}
    h2{margin:0 0 8px;font:200 clamp(26px,6vw,38px)/1.08 "Segoe UI",system-ui,sans-serif;letter-spacing:.01em;color:#f1ece4;outline:none}
    p{margin:0 0 12px}
    p.s{color:#9a948a;font-size:12px;margin:14px 0 0}
    i{font-style:normal;color:#e0402f}
    a{color:#e9b2ac;text-underline-offset:3px}
    ul{list-style:none;margin:0 0 16px;padding:0;border-top:1px solid rgba(255,255,255,.1)}
    li{border-bottom:1px solid rgba(255,255,255,.1)}
    label,.r{display:grid;grid-template-columns:22px 1fr;gap:2px 8px;padding:9px 0}
    label{cursor:pointer}
    li b{font-weight:400;color:#f1ece4}
    li span{grid-column:2;color:#a39d93;font-size:12px;line-height:1.5}
    li em{font-style:normal;color:#e0402f}
    input{appearance:none;-webkit-appearance:none;width:15px;height:15px;margin:3px 0 0;border:1px solid #8d867c;background:#000;cursor:pointer}
    input:checked{background:#c4211c;box-shadow:inset 0 0 0 3px #000;border-color:#e0402f}
    .b{display:grid;grid-template-columns:1fr 1fr;gap:10px}
    button{font:14px/1.3 "Segoe UI",system-ui,sans-serif;letter-spacing:.06em;color:#fff;cursor:pointer;background:rgba(196,33,28,.20);border:1px solid rgba(224,64,47,.75);border-radius:2px;padding:12px 10px;min-height:46px}
    button:hover{background:rgba(196,33,28,.5)}
    .b [data-a=scelte],.b [data-a=chiudi]{min-height:40px;padding:8px;background:transparent;border-color:rgba(255,255,255,.28);font-size:13px;color:#cfcac2}
    button:focus-visible,a:focus-visible,input:focus-visible{outline:2px solid #fff;outline-offset:2px}
    .err{color:#ff8d7e;margin:10px 0 0}.err:empty{display:none}
    @media(max-width:480px){.c{padding:16px 15px}dialog{padding:10px}svg{display:none}}
    @media(prefers-reduced-motion:reduce){dialog[open],.pal,.s0{animation:none}}`;
  const OCCHIO = '<svg viewBox="0 0 54 32" aria-hidden="true"><g class="pal"><path d="M2 16C12 2 42 2 52 16C42 30 12 30 2 16Z" fill="#e9e2d6"/><circle cx="27" cy="16" r="8.5" fill="#8f1512"/><circle cx="27" cy="16" r="4" fill="#000"/></g></svg>';

  let host, box, striscia;
  function monta() {
    host = document.createElement('div');
    host.id = 'eb-consenso';
    const root = host.attachShadow({ mode: 'open' }); if (window.Profilo) window.Profilo.osserva(root);
    root.innerHTML = `<style>${STILE}</style><dialog aria-labelledby="tit"><div class="f">
      <div class="t"><span>liminal.exe · <b>consenso</b></span><span>cookie</span></div><div class="c"></div></div></dialog>
      <div class="s0" role="region" aria-label="cookie" hidden><p><i>&gt;</i> Video, telecomando e alcune immagini chiamano servizi esterni, come YouTube: vedono il tuo IP e possono usare cookie. <button class="piu" data-a="piu">approfondisci</button></p>
      <div class="bb"><button data-a="si">Accetta</button><button data-a="no">Rifiuta</button></div></div>`;
    striscia = root.querySelector('.s0');
    striscia.querySelectorAll('button').forEach(b => b.onclick = () => {
      if (b.dataset.a === 'piu') { apri(); return; }
      const n = {}; for (const k of VOCI) n[k] = b.dataset.a === 'si'; salva(n);
    });
    box = root.querySelector('dialog');
    // i tasti e i tocchi qui dentro non arrivano al gioco sotto
    for (const ev of ['click', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'wheel', 'keydown', 'keyup']) host.addEventListener(ev, e => e.stopPropagation(), { passive: true });
    box.addEventListener('cancel', e => { e.preventDefault(); box.close(); });   // chiudere non e' scegliere: resta la striscia
    document.body.append(host);
  }
  function disegna() {
    const c = box.querySelector('.c');
    c.innerHTML = `${OCCHIO}<h2 id="tit" tabindex="-1">Chi può guardare.</h2>
      <p><i>&gt;</i> Alcune cose qui dentro si accendono chiamando qualcuno fuori. <i>Decidi tu.</i></p>
      <ul>${VOCI.map(k => `<li><label><input type="checkbox" value="${k}"${si(k) ? ' checked' : ''}><b>${TESTI[k][0]}</b><span>${TESTI[k][1]}</span></label></li>`).join('')}</ul>
      <div class="b"><button data-a="si">Accetta tutto</button><button data-a="no">Rifiuta tutto</button><button data-a="scelte">Salva la scelta</button><button data-a="chiudi">Chiudi</button></div>
      <p class="s">Il sito non ha pubblicità né statistiche. Ricorda solo i tuoi progressi, sul tuo dispositivo. La webcam si accende solo se la accendi tu. <i>Lucidus è un gioco:</i> negozio, ordini e pagamenti sono finti, niente è reale. Puoi cambiare idea dal menu o da <a target="_blank" rel="noopener" href="${new URL('privacy.html', base)}">privacy e cookie</a>.</p>
      <p class="err" role="status"></p>`;
    c.querySelectorAll('button').forEach(b => b.onclick = () => {
      const a = b.dataset.a;
      if (a === 'chiudi') { box.close(); return; }
      const n = {};
      for (const k of VOCI) n[k] = a === 'si' || (a === 'scelte' && c.querySelector(`input[value="${k}"]`).checked);
      salva(n);
    });
    c.querySelector('h2').focus({ preventScroll: true });
    box.scrollTop = 0;
  }
  function salva(n) {
    let scritto = true;
    try { localStorage.setItem(CHIAVE, JSON.stringify({ ...n, quando: Date.now() })); } catch { scritto = false; }
    // gli schermi e le figure si decidono al caricamento: se qui cambiano, la pagina riparte
    const riparte = (video && n.youtube !== partito.youtube) || (figure && n.immagini !== partito.immagini);
    if (riparte && scritto) {
      // chi accetta lo fa con un clic: dopo il ricaricamento il suono prova a partire da solo (kaoss3d/main.js)
      if (VOCI.some(k => n[k])) try { sessionStorage.setItem('eb.consenso.suona', '1'); } catch { }
      location.reload(); return;
    }
    if (riparte) { if (box) box.querySelector('.err').textContent = 'Il browser non mi lascia ricordare la scelta: gli schermi restano spenti.'; if (scelta) return; n = NIENTE; }
    scelta = { ...n };
    if (!video) window.videoEsterni = si('youtube');
    chiudi();
    window.dispatchEvent(new Event('consenso'));
  }
  function chiudi() { if (box && box.open) box.close(); if (striscia) striscia.hidden = true; }

  // in una finestrella (un video in una finestra del desktop) la domanda la fa la pagina grande
  function grande() {
    try { return top !== self && top.Consenso && innerWidth < top.innerWidth - 4 ? top.Consenso : null; } catch { return null; }
  }
  function apri() {
    const g = grande(); if (g) { g.apri(); return; }
    if (document.pointerLockElement) document.exitPointerLock();
    if (!host) monta();
    disegna();
    if (!box.open) box.showModal();
    box.querySelector('h2').focus({ preventScroll: true });
  }
  window.Consenso = {
    si, apri,
    get scelto() { return !!scelta; },
    chiedi() { if (scelta) return; if (!host) monta(); striscia.hidden = false; },
    accetta(k) { salva({ ...NIENTE, ...scelta, [k]: true }); }
  };
  window.preferenzeVideo = apri;

  // la scelta fatta in un'altra scheda, o tornando indietro
  function riallinea() {
    const n = leggi() || NIENTE;
    if ((video && n.youtube !== partito.youtube) || (figure && n.immagini !== partito.immagini)) location.reload();
    else { scelta = leggi() || scelta; if (!video) window.videoEsterni = si('youtube'); if (scelta) chiudi(); }
  }
  addEventListener('storage', e => { if (e.key === CHIAVE) riallinea(); });
  addEventListener('pageshow', e => { if (e.persisted) riallinea(); });
  document.addEventListener('DOMContentLoaded', () => {
    let dentro = true; try { dentro = top !== self; } catch {}
    if (figure && !dentro) window.Consenso.chiedi();
    if (!senzaVideo) return;
    // chi ha rifiutato e preme su un video trova la domanda, non un rettangolo nero
    const spento = el => {
      if (el.tagName !== 'IFRAME' || el.hasAttribute('srcdoc') || !/youtube(-nocookie)?\.com\/embed\//.test(el.src)) return;
      el.title = 'schermo spento';
      el.srcdoc = '<!doctype html><html lang="it"><body style="margin:0;background:#050303;display:grid;place-items:center;height:100vh"><button style="font:13px/1.6 Consolas,monospace;letter-spacing:.08em;color:#f1ece4;background:rgba(196,33,28,.2);border:1px solid #c4211c;padding:12px 18px;cursor:pointer" onclick="parent.Consenso.apri()">schermo spento<br>&gt; accendilo</button></body></html>';
    };
    document.querySelectorAll('iframe').forEach(spento);
    new MutationObserver(l => {
      for (const m of l) {
        if (m.type === 'attributes') spento(m.target);
        for (const n of m.addedNodes) if (n.nodeType === 1) { spento(n); if (n.firstElementChild) n.querySelectorAll('iframe').forEach(spento); }
      }
    }).observe(document.body, { subtree: true, childList: true, attributeFilter: ['src'] });
  });
})();
