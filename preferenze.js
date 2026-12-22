// Eseguito in head prima delle risorse facoltative. Se lo storage è bloccato resta la modalità locale.
(() => {
  const chiave = 'eb.youtube.v1';
  const base = new URL('.', document.currentScript.src);
  const video = document.currentScript.hasAttribute('data-video');
  function scelta() {
    try { return sessionStorage.getItem(chiave) === 'si'; } catch { return false; }
  }
  window.videoEsterni = scelta();
  if (video && !window.videoEsterni) {
    const meta = document.createElement('meta');
    meta.httpEquiv = 'Content-Security-Policy';
    meta.content = "frame-src 'self' blob: data:; img-src 'self' blob: data: https://upload.wikimedia.org https://commons.wikimedia.org https://picsum.photos https://fastly.picsum.photos";
    document.head.append(meta);
  }
  addEventListener('pageshow', e => {
    if (e.persisted && scelta() !== window.videoEsterni) location.reload();
  });
  document.addEventListener('DOMContentLoaded', () => {
    const incorporata = top !== self;
    if (incorporata) {
      try { window.preferenzeVideo = () => top.preferenzeVideo?.(); } catch {}
    }
    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;bottom:max(5px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);z-index:2147483647;pointer-events:auto;display:block';
    const root = host.attachShadow({mode:'open'});
    root.innerHTML = `<style>
      *{box-sizing:border-box;font:15px/1.45 system-ui,sans-serif;letter-spacing:normal;text-transform:none;text-align:left}
      button,dialog{background:#171719;color:#fff;border:1px solid #888;border-radius:6px;padding:10px 14px}
      button{cursor:pointer;text-align:center}button:hover,button:focus-visible{outline:2px solid #f98}
      #open{font:13px/1.3 system-ui;white-space:nowrap;padding:7px 12px;background:#141417ee}
      dialog{position:fixed;inset:0;margin:auto;padding:20px;max-width:min(420px,94vw);max-height:88dvh;overflow:auto;touch-action:pan-y}
      dialog::backdrop{background:#000b}h2{font-size:21px;margin:0}a{color:#ffbda8}
      section{display:flex;flex-wrap:wrap;gap:8px}section button{flex:1}
    </style>
    <button id="open" aria-haspopup="dialog">Privacy · Video ${window.videoEsterni?'on':'off'}</button>
    <dialog aria-labelledby="tit"><h2 id="tit">Video e anteprime YouTube</h2>
      <p>Se li attivi, anche gli schermi animati possono collegarsi automaticamente a Google e YouTube. Riceveranno indirizzo IP, dati del browser e richieste dei video. Possono usare cookie e altri identificatori, anche fuori dallo SEE.</p>
      <p>La scelta vale in questa scheda. Puoi cambiarla qui. Cambiare modalità ricarica la pagina e può interrompere la partita. Puoi continuare senza video.</p>
      <p><a target="_blank" rel="noopener" href="${new URL('privacy.html',base)}">Privacy, cookie e contatti</a></p>
      <section><button id="no">Disattiva</button><button id="yes">Attiva</button></section>
      <p role="status"></p><button id="close">Chiudi</button>
    </dialog>`;
    const box = root.querySelector('dialog');
    const apri = () => { document.exitPointerLock?.(); if (!box.open) box.showModal(); };
    if (!incorporata) window.preferenzeVideo = apri;
    root.querySelector('#open').onclick = apri;
    root.querySelector('#close').onclick = () => box.close();
    for (const evento of ['click','pointerdown','pointerup','keydown','touchstart']) host.addEventListener(evento, e => e.stopPropagation());
    for (const id of ['yes','no']) root.querySelector('#'+id).onclick = () => {
      const si = id === 'yes';
      if (si === window.videoEsterni) return box.close();
      try {
        if (si) sessionStorage.setItem(chiave,'si'); else sessionStorage.removeItem(chiave);
        location.reload();
      } catch { root.querySelector('[role=status]').textContent = 'Preferenza non salvata. Verifica le impostazioni del browser.'; }
    };
    if (!incorporata) document.body.append(host);
    if (!window.videoEsterni && video) {
      // Un player esplicitamente aperto deve offrire un comando, non un rettangolo vuoto.
      const aggiorna = el => {
        if (el.tagName !== 'IFRAME' || !el.matches('iframe[src*="youtube.com/embed/"],iframe[src*="youtube-nocookie.com/embed/"]')) return;
        if (el.hasAttribute('srcdoc')) return;
        el.title = 'Preferenze YouTube';
        el.srcdoc = '<!doctype html><html lang="it"><body style="margin:0;background:#171719;color:white;display:grid;place-items:center;height:100vh"><button style="padding:12px;cursor:pointer" onclick="parent.preferenzeVideo()">Video YouTube disattivato · Preferenze</button></body></html>';
      };
      document.querySelectorAll('iframe').forEach(aggiorna);
      new MutationObserver(list => {
        for (const m of list) if (m.type === 'attributes') aggiorna(m.target);
        for (const m of list) for (const n of m.addedNodes) if (n.nodeType === 1) {
          if (n.tagName === 'IFRAME') aggiorna(n);
          else if (n.firstElementChild) n.querySelectorAll('iframe').forEach(aggiorna);
        }
      }).observe(document.body,{subtree:true,childList:true,attributeFilter:["src"]});
    }
  });
})();
