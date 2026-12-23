/* =========================================================
   LE TRANSIZIONI: il gioco perde il segnale e per un po' va in onda
   MEMORIE DEL COSMO, a tutto schermo. Mentre difendi un ripetitore lo
   schermo della piazza non lo guarda nessuno: i video si vedono qui,
   quando il ripetitore e' preso.

     const T = creaTransizione({ occhio: urlDelleOcchiate, touch });
     await T.vai({ video: 'idYouTube', da: 0, per: 40, sotto: '...' });

   · il 3D e' fermo (chi chiama mette ctx.pausa): la scheda video fa solo il video
   · finche' il video non parte: l'occhio di Memorie del Cosmo nella neve
   · se gli schermi esterni non sono stati accettati, o la rete non
     risponde, resta l'occhio e dura pochi secondi
   · un tocco, un clic o un tasto: si continua. Il tocco non arriva al gioco
   ========================================================= */
export function creaTransizione({ occhio, touch }) {
  const el = document.createElement('div'); el.id = 'trans3d'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Memorie del Cosmo');
  const css = document.createElement('style'); css.textContent = `
  #trans3d{position:fixed;inset:0;z-index:95;overflow:hidden;background:transparent;touch-action:none;user-select:none;-webkit-user-select:none;font:12px Inconsolata,Consolas,monospace;color:#efe8d6}#trans3d[hidden]{display:none}
  #trans3d canvas{position:absolute;inset:0;width:100%;height:100%}#trans3d .vi{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);opacity:0;transition:opacity .5s;background:#000;filter:contrast(1.12) saturate(.9)}#trans3d .vi.on{opacity:1}#trans3d iframe{border:0;width:100%;height:100%;pointer-events:none}
  #trans3d .ri{position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.22) 0 1px,transparent 1px 3px),radial-gradient(ellipse at 50% 50%,transparent 58%,rgba(0,0,0,.62));opacity:0;transition:opacity .4s}#trans3d.pieno .ri{opacity:1}
  #trans3d .ti{position:absolute;left:max(18px,env(safe-area-inset-left));bottom:max(16px,env(safe-area-inset-bottom));letter-spacing:.2em;opacity:0;transition:opacity .6s;text-shadow:0 1px 4px #000}#trans3d .ti b{display:block;font:700 clamp(18px,3.4vw,34px)/1.05 "Arial Narrow",Arial,sans-serif;letter-spacing:.02em}
  #trans3d .co{position:absolute;right:max(18px,env(safe-area-inset-right));bottom:max(18px,env(safe-area-inset-bottom));padding:8px 14px;border:1px solid rgba(239,232,214,.45);background:rgba(4,4,6,.55);opacity:0;transition:opacity .6s}#trans3d.pieno .ti,#trans3d.pieno .co{opacity:1}`;
  document.head.appendChild(css);
  el.innerHTML = `<canvas></canvas><div class="vi"></div><div class="ri"></div><div class="ti"><b>MEMORIE DEL COSMO</b><span></span></div><div class="co">${touch ? 'tocca per continuare' : 'un tasto per continuare'}</div>`;
  document.body.appendChild(el);
  const cv = el.querySelector('canvas'), x = cv.getContext('2d'), vi = el.querySelector('.vi'), so = el.querySelector('.ti span'); let foto = null, corre = false;
  const im = () => { if (!foto) { foto = new Image(); foto.src = occhio; } return foto; };

  /* la neve e l'occhio, su una tela piccola: 192 x 108 pixel tirati a tutto schermo. k = quanto schermo e' gia' perso */
  function disegna(t, k) {
    const W = 192, H = 108; if (cv.width !== W) { cv.width = W; cv.height = H; } x.clearRect(0, 0, W, H); x.imageSmoothingEnabled = false;
    const piena = k >= 1; if (piena) { x.fillStyle = '#050407'; x.fillRect(0, 0, W, H); const f = im(); if (f.complete && f.naturalWidth) { const q = Math.floor(t * 11) % 60, fw = f.naturalWidth / 10, fh = f.naturalHeight / 6, s = 84; x.globalAlpha = .9; x.drawImage(f, (q % 10) * fw, Math.floor(q / 10) * fh, fw, fh, (W - s) / 2, (H - s) / 2 - 6, s, s); x.globalAlpha = 1; } }
    const righe = piena ? 26 : Math.ceil(H * k); for (let i = 0; i < righe; i++) { const y = (Math.random() * H) | 0, h = 1 + (Math.random() * (piena ? 2 : 1 + 9 * k)) | 0, v = (Math.random() * 90) | 0; x.fillStyle = Math.random() < .16 ? `rgba(196,33,28,${piena ? .25 : .9})` : `rgba(${v},${v},${v + 8},${piena ? .28 : .96})`; x.fillRect(piena || k > .8 ? 0 : (Math.random() * W * (1 - k)) | 0, y, W, h); }
    for (let i = 0; i < (piena ? 500 : 900 * k); i++) { const v = (90 + Math.random() * 150) | 0; x.fillStyle = `rgba(${v},${v},${v + 10},${piena ? .30 : .7})`; x.fillRect((Math.random() * W) | 0, (Math.random() * H) | 0, 1 + (Math.random() * 2 | 0), 1); }
  }

  function vai({ video, da = 0, per = 40, sotto = '' } = {}) {
    if (corre) return Promise.resolve(); corre = true; im();
    return new Promise(fatto => {
      const si = !!video && !!window.videoEsterni, t0 = performance.now(); let fase = 'entra', tf = t0, ifr = null, parte = 0, chiude = false, vivo = true, volume = 0;
      el.classList.remove('pieno'); vi.classList.remove('on'); vi.innerHTML = ''; so.textContent = si ? sotto : 'per vedere i video: menu · schermi e cookie'; el.hidden = false;
      const w = Math.min(innerWidth, innerHeight * 16 / 9), W = innerWidth / innerHeight > 1.2 ? Math.max(innerWidth, innerHeight * 16 / 9) : w; vi.style.width = W + 'px'; vi.style.height = W * 9 / 16 + 'px';
      const manda = (func, args = []) => { try { ifr && ifr.contentWindow && ifr.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args }), '*'); } catch (e) { } };
      const ascolta = e => { if (!ifr || e.source !== ifr.contentWindow || typeof e.data !== 'string' || e.data[0] !== '{') return; try { const d = JSON.parse(e.data), st = d.info && d.info.playerState; if (st === 1 && !parte) { parte = performance.now(); vi.classList.add('on'); manda('unMute'); manda('setVolume', [70]); } if (st === 0 || d.event === 'onError') esci(); } catch (er) { } };
      addEventListener('message', ascolta);
      if (si) { vi.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${video}?autoplay=1&mute=1&controls=0&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3&disablekb=1&enablejsapi=1&start=${Math.floor(da)}&origin=${encodeURIComponent(location.origin)}" allow="autoplay; encrypted-media" tabindex="-1" title="Memorie del Cosmo"></iframe>`; ifr = vi.firstChild; ifr.addEventListener('load', () => { const a = () => { try { ifr && ifr.contentWindow && ifr.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'trans', channel: 'widget' }), '*'); } catch (e) { } }; a(); setTimeout(a, 700); setTimeout(a, 2000); }); }
      function esci() { if (chiude) return; chiude = true; fase = 'esce'; tf = performance.now(); el.classList.remove('pieno'); vi.classList.remove('on'); manda('pauseVideo'); }
      const premi = e => { e.stopImmediatePropagation(); if (e.cancelable && e.type !== 'pointerup') e.preventDefault(); if (/^(pointerdown|mousedown|keydown)$/.test(e.type) && performance.now() - t0 > 1100) esci(); }, TIPI = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'touchstart', 'keydown', 'wheel']; for (const t of TIPI) addEventListener(t, premi, { capture: true, passive: false });
      function giro(ora) {
        if (!vivo) return; const t = (ora - t0) / 1000, tt = (ora - tf) / 1000;
        if (fase === 'entra') { const k = Math.min(1, tt / .55); disegna(t, k * k); if (k >= 1) { fase = 'va'; tf = ora; el.classList.add('pieno'); } }
        else if (fase === 'va') { if (!parte || ora - parte < 700) disegna(t, 1); if (parte ? ora - parte > per * 1000 : tt > (si ? 8 : 4.6)) esci(); }
        else { const k = 1 - Math.min(1, tt / .5); disegna(t, k * k * .98); if (k <= 0) { vivo = false; el.hidden = true; vi.innerHTML = ''; ifr = null; removeEventListener('message', ascolta); for (const q of TIPI) removeEventListener(q, premi, { capture: true }); corre = false; fatto(!!parte); return; } }
        requestAnimationFrame(giro);
      }
      requestAnimationFrame(giro);
    });
  }
  return { vai, get corre() { return corre; } };
}
