/* ============================================================
   liminal.exe — l'accensione del sito.
   È la prima pagina (index.html) e pesa pochissimo: niente React,
   niente Tailwind, niente radio. Accende il "computer" (motore
   liminal), chiede l'accesso (basta un click) e poi fa scegliere
   come entrare; ogni scelta carica UNA pagina sola:
     · sito classico  → sito.html (il portfolio di prima)
     · sito 2D        → il gioco (museo.html)
     · sito desktop   → Zona Larga (desktop/index.html)
     · sito 3D        → il corridoio di Radio KaOsS 3D (radio-kaoss.html)
   Una volta acceso, nella stessa sessione si torna subito alla
   scelta: index.html?riavvio rifà tutta l'accensione.
   L'aria è quella di un computer che non è del tutto tuo: grana,
   righe del tubo, scatti di colore, cose che guardano.
   ============================================================ */
(function () {
  'use strict';
  var q = location.search;
  var CHIAVE = 'liminal/acceso';
  var forza = /[?&](riavvio|liminal)\b/.test(q);
  var giaAcceso = false;
  try { giaAcceso = !forza && !!sessionStorage.getItem(CHIAVE); } catch (e) { /* niente */ }

  var BASE = (document.currentScript && document.currentScript.src || '').replace(/liminal\/avvio\.js.*$/, '');
  // liminal aperto dentro il sito che e' gia' dentro liminal: si apre al posto di tutto, non dentro
  try { if (window.top !== window && window.top.LiminalDentro) { window.top.location.href = location.href; return; } } catch (e) { /* niente */ }

  /* il logo: una porta socchiusa, e nella fessura qualcuno guarda */
  var LOGO = '<svg viewBox="0 0 64 64" aria-hidden="true">' +
    '<rect x="13" y="5" width="38" height="54" fill="#000" stroke="currentColor" stroke-width="2.5"/>' +
    '<path d="M13 5l17 5v54l-17-5z" fill="currentColor"/>' +
    '<ellipse class="lm-occhio" cx="38" cy="30" rx="5.5" ry="2.4" fill="#e9e2d6"/><circle class="lm-pupilla" cx="38" cy="30" r="1.6" fill="#000"/>' +
    '<path d="M50 19c-3 1-5 1-6 3M50 23c-3 0-5 1-6 2.5M50 27c-2.5 0-4 .5-5 2" stroke="#e9e2d6" stroke-width="1.3" fill="none" stroke-linecap="round"/>' +
    '</svg>';

  var css = '' +
    '#liminal{position:fixed;inset:0;z-index:2147483000;background:#030303;color:#cfcac2;font:14px/1.4 "Segoe UI",system-ui,-apple-system,Arial,sans-serif;display:flex;align-items:center;justify-content:center;text-align:center;-webkit-user-select:none;user-select:none;overflow:hidden;transition:opacity .6s}' +
    '#liminal *{box-sizing:border-box}' +
    /* righe del tubo, grana, vignetta: sopra a tutto */
    '#liminal::before{content:"";position:absolute;inset:0;z-index:50;pointer-events:none;background:repeating-linear-gradient(to bottom,rgba(0,0,0,.28) 0 1px,transparent 1px 3px),radial-gradient(ellipse at center,transparent 45%,rgba(0,0,0,.75) 100%)}' +
    '#liminal .grana{position:absolute;inset:-50%;z-index:49;pointer-events:none;opacity:.09;background-image:url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'160\' height=\'160\'><filter id=\'n\'><feTurbulence type=\'fractalNoise\' baseFrequency=\'.9\' numOctaves=\'2\' stitchTiles=\'stitch\'/></filter><rect width=\'100%\' height=\'100%\' filter=\'url(%23n)\'/></svg>");animation:lmGrana .5s steps(4) infinite}' +
    '@keyframes lmGrana{0%{transform:translate(0,0)}25%{transform:translate(-7%,4%)}50%{transform:translate(5%,-6%)}75%{transform:translate(-3%,7%)}}' +
    '#liminal.scatto{animation:lmScatto .16s steps(2) 1;text-shadow:3px 0 rgba(255,0,40,.7),-3px 0 rgba(0,220,255,.6)}' +
    '@keyframes lmScatto{0%{transform:translate(-6px,0) skewX(4deg);filter:hue-rotate(90deg)}50%{transform:translate(5px,1px);clip-path:inset(20% 0 35% 0)}100%{transform:none}}' +
    '#liminal .fase{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;width:100%;height:100%;padding:24px;animation:lmIn .5s ease-out}' +
    '@keyframes lmIn{from{opacity:0;filter:blur(6px)}}' +
    '#liminal .logo{width:80px;height:80px;color:#bdb6aa;filter:drop-shadow(0 0 14px rgba(196,33,28,.25))}' +
    '#liminal .logo svg{width:100%;height:100%}' +
    '#liminal .lm-occhio,#liminal .lm-pupilla{animation:lmBatte 5.5s infinite;transform-origin:38px 30px}' +
    '@keyframes lmBatte{0%,46%,50%,100%{transform:scaleY(1)}48%{transform:scaleY(.05)}}' +
    '#liminal .nome{font:300 28px "Segoe UI",system-ui,sans-serif;letter-spacing:.12em;color:#e6e0d6}' +
    '#liminal .nome i{font-style:normal;color:#c4211c}' +
    '#liminal .piccolo{font:11px Consolas,"Lucida Console",monospace;letter-spacing:.18em;opacity:.4;text-transform:uppercase}' +
    '#liminal .ruota{width:34px;height:34px;position:relative}' +
    '#liminal .ruota i{position:absolute;left:15px;top:0;width:4px;height:4px;border-radius:50%;background:#e6e0d6;transform-origin:2px 17px;animation:lmGira 1.6s cubic-bezier(.5,.1,.5,.9) infinite}' +
    '#liminal .ruota i:last-child{background:#c4211c}' +
    '@keyframes lmGira{to{transform:rotate(360deg)}}' +
    '#liminal .log{font:12px Consolas,"Lucida Console",monospace;text-align:left;color:#7d8590;min-height:9em;width:min(440px,90vw);white-space:pre-wrap}' +
    '#liminal .log b{font-weight:400;color:#c4211c}' +
    '#liminal .log u{text-decoration:none;animation:lmCursore 1s steps(1) infinite}' +
    '@keyframes lmCursore{50%{opacity:0}}' +
    '#liminal .sfondo{position:absolute;inset:0;background:radial-gradient(14% 5% at 30% 80%,rgba(233,226,214,.55),transparent 70%),radial-gradient(120% 80% at 50% 112%,#1a3a14 0,#0b1d0c 35%,transparent 36%),linear-gradient(#081b38,#2c4e78 60%,#6c8aa6);filter:blur(16px) brightness(.45) saturate(.7);transform:scale(1.12);animation:lmRespira 9s ease-in-out infinite}' +
    '@keyframes lmRespira{50%{transform:scale(1.16);filter:blur(18px) brightness(.38) saturate(.6)}}' +
    '#liminal .login{position:relative;cursor:pointer}' +
    '#liminal .avatar{position:relative;width:118px;height:118px;border-radius:50%;background:#111 center/cover;box-shadow:0 0 0 2px rgba(255,255,255,.18),0 10px 40px rgba(0,0,0,.7);filter:grayscale(.6) contrast(1.15)}' +
    '#liminal .avatar::after{content:"";position:absolute;inset:0;border-radius:50%;background:inherit;opacity:.25;transform:translate(9px,-4px);filter:blur(1px);mix-blend-mode:screen;animation:lmDoppio 7s infinite}' +
    '@keyframes lmDoppio{0%,90%,100%{transform:translate(9px,-4px)}93%{transform:translate(-14px,3px)}}' +
    '#liminal .utente{font:300 28px "Segoe UI",system-ui,sans-serif;color:#f1ece4;letter-spacing:.04em}' +
    '#liminal button{font:inherit;color:#fff;cursor:pointer}' +
    '#liminal .accedi{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.22);border-radius:2px;padding:9px 34px;font-size:14px;letter-spacing:.1em}' +
    '#liminal .accedi:hover,#liminal .accedi:focus-visible{background:rgba(196,33,28,.35);border-color:#c4211c;outline:none}' +
    '#liminal .ora{position:absolute;left:28px;bottom:24px;text-align:left;color:#f1ece4;z-index:2}' +
    '#liminal .ora b{display:block;font:200 64px/1 "Segoe UI",system-ui,sans-serif}' +
    '#liminal .scelte{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;width:min(1040px,100%)}' +
    '#liminal .scelta{position:relative;display:flex;flex-direction:column;align-items:center;gap:12px;padding:26px 16px 22px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.1);border-radius:2px;text-align:center;transition:background .2s,border-color .2s}' +
    '#liminal .scelta:hover,#liminal .scelta:focus-visible{background:rgba(196,33,28,.1);border-color:#c4211c;outline:none;animation:lmTrema .25s steps(3) 2}' +
    '@keyframes lmTrema{33%{transform:translate(-1px,1px)}66%{transform:translate(1px,-1px)}}' +
    '#liminal .scelta svg{width:58px;height:58px}' +
    '#liminal .scelta div{display:flex;flex-direction:column;align-items:inherit;gap:6px}' +
    '#liminal .scelta b{font:600 16px "Segoe UI",system-ui,sans-serif;letter-spacing:.03em}' +
    '#liminal .scelta span{font-size:12px;color:#9a948a;line-height:1.45}' +
    '#liminal .scelta em{position:absolute;top:-9px;right:10px;font:10px Consolas,monospace;font-style:normal;letter-spacing:.12em;text-transform:uppercase;background:#c4211c;color:#fff;padding:2px 7px}' +
    '#liminal .titolo{font:300 24px "Segoe UI",system-ui,sans-serif;margin:0;color:#f1ece4;text-transform:none;letter-spacing:.02em}' +
    '#liminal .sotto{font:11px Consolas,monospace;letter-spacing:.2em;color:#c4211c;opacity:0;margin-top:-14px;animation:lmAppare 9s 3s infinite}' +
    '@keyframes lmAppare{0%,88%,100%{opacity:0}90%,95%{opacity:.75}}' +
    /* l'errore del sito 3D */
    '#liminal .errore{position:absolute;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:rgba(40,0,0,.55);animation:lmIn .15s}' +
    '#liminal .err{width:min(470px,92vw);background:#120202;border:1px solid #ff2a1a;box-shadow:0 0 0 1px #000,0 0 60px rgba(255,20,10,.45);text-align:left;animation:lmErr .5s steps(2) 3}' +
    '@keyframes lmErr{0%{transform:translate(-4px,2px)}50%{transform:translate(4px,-2px)}}' +
    '#liminal .err-t{display:flex;justify-content:space-between;background:#c4211c;color:#fff;padding:5px 10px;font-size:12px;letter-spacing:.05em}' +
    '#liminal .err-c{display:flex;gap:16px;padding:20px 20px 10px}' +
    '#liminal .err-c svg{width:44px;height:44px;flex:none}' +
    '#liminal .err-c b{display:block;color:#ff3b2b;font:700 17px Consolas,monospace;letter-spacing:.06em;margin-bottom:8px;text-shadow:0 0 10px rgba(255,40,20,.7)}' +
    '#liminal .err-c p{margin:0;color:#e9b2ac;font-size:13px;line-height:1.5}' +
    '#liminal .err-barra{margin:10px 20px 18px;height:6px;background:#2a0505;border:1px solid #5a0c08}' +
    '#liminal .err-barra i{display:block;height:100%;width:0;background:#ff2a1a;animation:lmCarica 2.6s steps(14) forwards}' +
    '@keyframes lmCarica{to{width:100%}}' +
    '#liminal .lampo{position:absolute;inset:0;z-index:48;background:#000 center/contain no-repeat;filter:invert(1) contrast(2.2) grayscale(1);mix-blend-mode:difference}' +
    '@media (max-width:820px){#liminal .scelte{grid-template-columns:repeat(2,minmax(0,1fr))}}' +
    '@media (max-width:600px){#liminal .scelte{grid-template-columns:1fr;gap:10px}#liminal .scelta{flex-direction:row;text-align:left;padding:13px 14px;gap:14px}#liminal .scelta svg{width:42px;height:42px;flex:none}#liminal .scelta div{gap:2px;align-items:flex-start}#liminal .ora b{font-size:48px}#liminal .fase{gap:16px}}' +
    /* la presentazione: il video a tutto schermo dopo l'accesso. Sopra c'e' ancora la grana e le righe del tubo (z 49-50) */
    '#liminal .pres{position:fixed;inset:0;z-index:47;background:#000;opacity:0;transition:opacity .9s ease;display:flex;align-items:center;justify-content:center;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
    '#liminal .pres.on{opacity:1}' +
    '#liminal .pres video{width:100%;height:100%;object-fit:contain;background:#000;display:block;pointer-events:none}' +
    '#liminal .pres-salta{position:absolute;top:calc(20px + env(safe-area-inset-top,0px));right:calc(24px + env(safe-area-inset-right,0px));font:11px Consolas,"Lucida Console",monospace;letter-spacing:.3em;text-transform:uppercase;color:#f1ece4;text-shadow:0 0 10px #000,0 0 3px #000;opacity:0;animation:lmPresSalta 1.2s 1.1s ease forwards,lmPresRespira 3.4s 2.4s ease-in-out infinite;pointer-events:none;white-space:nowrap}' +
    '#liminal .pres-salta::after{content:" »";color:#c4211c;letter-spacing:0}' +
    '#liminal .pres-salta i{position:absolute;left:0;right:0;bottom:-7px;height:1px;background:rgba(255,255,255,.18)}' +
    '#liminal .pres-salta i u{display:block;height:100%;background:#c4211c;transform-origin:0 50%;transform:scaleX(0);box-shadow:0 0 6px rgba(196,33,28,.9)}' +
    '#liminal .pres.tenendo .pres-salta,#liminal .pres.tocco .pres-salta{opacity:.95!important}' +
    '@media (max-width:600px){#liminal .pres-salta{font-size:10px;letter-spacing:.2em;right:calc(16px + env(safe-area-inset-right,0px));white-space:normal;text-align:right;max-width:150px;line-height:1.6}}' +
    '@keyframes lmPresSalta{to{opacity:.58}}' +
    '@keyframes lmPresRespira{0%,100%{opacity:.58}50%{opacity:.3}}' +
    '#liminal .pres-att{position:absolute;left:0;right:0;top:50%;text-align:center;font:11px Consolas,"Lucida Console",monospace;letter-spacing:.3em;text-transform:uppercase;color:#cfcac2;opacity:0;transition:opacity .3s;pointer-events:none}' +
    '#liminal .pres.attesa .pres-att{opacity:.7;transition-delay:.7s}' +
    '#liminal .pres-barra{position:absolute;left:0;right:0;bottom:0;height:2px;background:rgba(255,255,255,.07);pointer-events:none}' +
    '#liminal .pres-barra i{display:block;height:100%;background:#c4211c;transform-origin:0 50%;transform:scaleX(0);box-shadow:0 0 8px rgba(196,33,28,.8)}' +
    '#liminal .pres.esce{pointer-events:none;animation:lmPresEsce .85s ease-out forwards}' +
    '@keyframes lmPresEsce{0%{opacity:1}16%{opacity:1;transform:translate(-7px,0) skewX(3deg);filter:hue-rotate(70deg) contrast(1.5)}34%{opacity:.8;transform:translate(6px,1px);filter:none}100%{opacity:0}}' +
    '@media (prefers-reduced-motion:reduce){#liminal .grana,#liminal .sfondo{animation:none}#liminal .pres-salta{animation:none;opacity:.58}}';

  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  // tornando indietro col browser la pagina si riprende dalla cache: niente schermo nero
  addEventListener('pageshow', function (e) { if (e.persisted && L) L.style.opacity = '1'; });
  var L = document.createElement('div'); L.id = 'liminal'; L.setAttribute('role', 'dialog'); L.setAttribute('aria-label', 'liminal.exe');
  document.body.insertBefore(L, document.body.firstChild);

  var RUOTA = '<div class="ruota">' + [0, 1, 2, 3, 4].map(function (i) { return '<i style="animation-delay:' + (i * 0.12) + 's"></i>'; }).join('') + '</div>';
  var GRANA = '<div class="grana" aria-hidden="true"></div>';
  function fase(html) { L.innerHTML = GRANA + '<div class="fase">' + html + '</div>'; return L.lastChild; }

  /* gli scatti: ogni tanto lo schermo perde il segnale per un attimo.
     Più il programma è guasto (C, da 0 a 1, cresce scendendo nella
     scelta) più gli scatti sono spessi e lunghi. */
  var C = 0, calmo = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function bersaglio() { return L.querySelector('.pagina') || L; }
  function scatto() {
    if (!document.body.contains(L)) return;
    if (!calmo && Math.random() < 0.45 + C * 0.5) {
      var b = bersaglio(); b.classList.add('scatto');
      setTimeout(function () { b.classList.remove('scatto'); }, 170 + C * 260);
    }
    setTimeout(scatto, 2300 * (1 - C * 0.82));
  }
  scatto();

  /* ============================================================
     3 · la scelta — e sotto, il programma che si guasta.
     In cima le quattro porte, subito usabili. Chi scende trova il
     resto del programma: la diagnostica, il corridoio che si
     allunga, le porte che sono otto su sette, e in fondo il crollo.
     Più si scende più liminal.exe si rompe (C va da 0 a 1): righe
     strappate, finestre d'errore che si moltiplicano, il cursore che
     lascia la scia, il titolo della scheda che «non risponde».
     Risalendo torna tutto a posto. Le porte vere funzionano sempre.
     ============================================================ */
  var CSS2 = '' +
    '#liminal.scorre{display:block;overflow-x:hidden;overflow-y:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;text-align:center}' +
    '#liminal.scorre::-webkit-scrollbar{display:none}' +
    '#liminal.scorre::before,#liminal.scorre .grana{position:fixed}' +
    '#liminal .pagina{position:relative;z-index:2;--c:0;text-shadow:calc(var(--c)*3.5px) 0 rgba(255,0,40,.55),calc(var(--c)*-3.5px) 0 rgba(0,220,255,.45)}' +
    '#liminal .pagina.scatto{animation:lmScatto .16s steps(2) 1}' +
    '#liminal section{position:relative;min-height:100vh;min-height:100svh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:48px 22px}' +
    '#liminal .entra{animation:lmIn .6s ease-out}' +
    /* il logo grande con l'occhio che segue */
    '#liminal .logo.grande{width:96px;height:96px}' +
    '#liminal .titolo{font:200 clamp(30px,5.4vw,58px)/1.05 "Segoe UI",system-ui,sans-serif;letter-spacing:.01em}' +
    '#liminal .titolo span{display:inline-block;animation:lmLettera 7s infinite}' +
    '@keyframes lmLettera{0%,96%,100%{transform:none;color:inherit}97%{transform:translateY(-.06em) skewX(-14deg);color:#c4211c}}' +
    '#liminal .scelta{overflow:hidden;cursor:pointer;color:#fff;backdrop-filter:blur(2px)}' +
    '#liminal .scelta::after{content:"";position:absolute;left:0;right:0;top:-40%;height:40%;background:linear-gradient(transparent,rgba(196,33,28,.18),transparent);opacity:0;pointer-events:none}' +
    '#liminal .scelta:hover::after,#liminal .scelta:focus-visible::after{opacity:1;animation:lmPassa 1.1s linear infinite}' +
    '@keyframes lmPassa{to{top:110%}}' +
    '#liminal .scelta svg{transition:transform .3s}' +
    '#liminal .scelta:hover svg{transform:scale(1.08) rotate(-2deg)}' +
    '#liminal .scelta .cod{position:absolute;left:10px;top:8px;font:9px Consolas,monospace;letter-spacing:.14em;color:#5b6370}' +
    '#liminal .giu{position:absolute;bottom:22px;left:0;right:0;font:10px Consolas,monospace;letter-spacing:.32em;text-transform:uppercase;color:#7d8590;animation:lmGiu 2.4s ease-in-out infinite}' +
    '#liminal .giu b{display:block;font-weight:400;color:#c4211c;font-size:16px;letter-spacing:0;margin-top:4px}' +
    '@keyframes lmGiu{50%{transform:translateY(6px);opacity:.55}}' +
    /* la diagnostica */
    '#liminal .term{width:min(640px,100%);text-align:left;font:13px/1.75 Consolas,"Lucida Console",monospace;color:#7d8590;border:1px solid rgba(255,255,255,.08);background:rgba(0,0,0,.55);padding:18px 20px;min-height:19em}' +
    '#liminal .term .tt{display:flex;justify-content:space-between;border-bottom:1px solid rgba(196,33,28,.45);padding-bottom:8px;margin-bottom:12px;font-size:10px;letter-spacing:.24em;text-transform:uppercase;color:#9a948a}' +
    '#liminal .term .tt b,#liminal .term p b{color:#c4211c;font-weight:400}' +
    '#liminal .term p{margin:0;opacity:0;transform:translateX(-8px);transition:opacity .25s,transform .25s;white-space:pre-wrap}' +
    '#liminal .term p.on{opacity:1;transform:none}' +
    '#liminal .cpu{font:200 clamp(54px,13vw,150px)/1 "Segoe UI",system-ui,sans-serif;color:#f1ece4;letter-spacing:-.02em;font-variant-numeric:tabular-nums}' +
    '#liminal .cpu small{display:block;font:11px Consolas,monospace;letter-spacing:.3em;color:#7d8590;text-transform:uppercase;margin-top:6px}' +
    '#liminal .cpu.rossa{color:#ff3b2b}' +
    /* il corridoio */
    '#liminal .corr{height:320vh;padding:0;display:block}' +
    '#liminal .scena{position:sticky;top:0;height:100vh;height:100svh;overflow:hidden;display:flex;align-items:center;justify-content:center}' +
    '#liminal .telaio{position:absolute;left:50%;top:50%;width:46vmin;height:70vmin;margin:-35vmin 0 0 -23vmin;border:1px solid #bdb6aa;will-change:transform,opacity}' +
    '#liminal .telaio:nth-child(3n){border-color:#c4211c}' +
    '#liminal .fondo{position:absolute;left:50%;top:50%;width:3.2vmin;height:4.9vmin;margin:-2.45vmin 0 0 -1.6vmin;background:#000;box-shadow:0 0 30px 6px rgba(196,33,28,.5);border:1px solid #c4211c}' +
    '#liminal .fondo i{position:absolute;left:30%;top:42%;width:40%;height:9%;border-radius:50%;background:#e9e2d6;animation:lmBatte 4s infinite}' +
    '#liminal .scritta{position:relative;z-index:3;max-width:min(980px,88vw);font:200 clamp(24px,4.6vw,60px)/1.12 "Segoe UI",system-ui,sans-serif;color:#f1ece4;mix-blend-mode:difference;text-wrap:balance;transition:opacity .25s}' +
    '#liminal .scritta.cambia{opacity:0}' +
    '#liminal .fonte{position:absolute;top:26px;left:0;right:0;z-index:3;font:10px Consolas,monospace;letter-spacing:.3em;color:#7d8590;text-transform:uppercase}' +
    '#liminal .fonte i{font-style:normal;color:#c4211c}' +
    '#liminal .metri{position:absolute;bottom:28px;left:0;right:0;z-index:3;font:11px Consolas,monospace;letter-spacing:.3em;color:#9a948a;text-transform:uppercase}' +
    '#liminal .metri b{color:#c4211c;font-weight:400}' +
    /* otto porte su sette */
    '#liminal .otto{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;width:min(1040px,100%)}' +
    '#liminal .scelta.finta{border-style:dashed}' +
    '#liminal .scelta.finta b{color:#c4211c}' +
    '#liminal .scelta.murata{animation:lmMurata .4s steps(4);background:rgba(196,33,28,.25)}' +
    '@keyframes lmMurata{25%{transform:translate(-6px,2px)}50%{transform:translate(5px,-3px)}75%{transform:translate(-3px,1px)}}' +
    '#liminal .nota{font:11px Consolas,monospace;letter-spacing:.2em;color:#7d8590;text-transform:uppercase}' +
    /* il crollo */
    '#liminal .fine{min-height:120vh}' +
    '#liminal .bloccato{position:sticky;top:30vh;width:min(480px,92vw);background:#0d0d0f;border:1px solid #3a3a40;box-shadow:0 30px 80px rgba(0,0,0,.8),0 0 0 1px #000;text-align:left;font-size:13px}' +
    '#liminal .bloccato .bt{display:flex;justify-content:space-between;align-items:center;background:#1b1b20;padding:7px 10px;font-size:12px;color:#cfcac2}' +
    '#liminal .bloccato .bt span{opacity:.6}' +
    '#liminal .bloccato .bc{padding:20px 20px 8px;color:#cfcac2;line-height:1.55}' +
    '#liminal .bloccato .bc b{display:block;font:400 18px "Segoe UI",system-ui,sans-serif;color:#f1ece4;margin-bottom:8px}' +
    '#liminal .bloccato .bb{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;padding:14px 20px 18px}' +
    '#liminal .bloccato button,#liminal .pop button{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.2);padding:7px 16px;font-size:12px;letter-spacing:.04em}' +
    '#liminal .bloccato button:hover,#liminal .bloccato button:focus-visible,#liminal .pop button:hover{background:#c4211c;border-color:#c4211c;outline:none}' +
    /* gli strati sopra la pagina */
    '#liminal canvas.rumore,#liminal canvas.scie{position:fixed;inset:0;width:100%;height:100%;pointer-events:none}' +
    '#liminal canvas.rumore{z-index:30;image-rendering:pixelated;mix-blend-mode:screen;opacity:0}' +
    '#liminal canvas.scie{z-index:31}' +
    '#liminal .pops{position:fixed;inset:0;z-index:40;pointer-events:none}' +
    '#liminal .pop{position:absolute;width:min(300px,84vw);background:#120303;border:1px solid #ff2a1a;box-shadow:0 0 0 1px #000,0 12px 40px rgba(0,0,0,.7),0 0 40px rgba(255,20,10,.25);text-align:left;pointer-events:auto;animation:lmPop .22s steps(3)}' +
    '@keyframes lmPop{0%{transform:scale(.6);opacity:0}60%{transform:scale(1.04) translateX(3px)}}' +
    '#liminal .pop .pt{touch-action:none;cursor:move;display:flex;justify-content:space-between;align-items:center;background:#c4211c;color:#fff;padding:3px 4px 3px 9px;font-size:11px;letter-spacing:.04em}' +
    '#liminal .pop .pt button{padding:0 7px;border:0;background:transparent;font-size:14px;line-height:18px}' +
    '#liminal .pop .pc{display:flex;gap:12px;padding:14px 14px 4px;color:#e9b2ac;font-size:12.5px;line-height:1.45}' +
    '#liminal .pop .pc svg{width:28px;height:28px;flex:none}' +
    '#liminal .pop .pb{display:flex;justify-content:flex-end;padding:8px 12px 12px}' +
    '#liminal .pops.via .pop{opacity:.12;pointer-events:none;transition:opacity .3s}' +
    '#liminal .viso{position:absolute;inset:0;z-index:-1;background:center 30%/min(90vh,90vw) no-repeat;filter:grayscale(1) contrast(1.6) brightness(.5) blur(2px);opacity:.07;mix-blend-mode:screen;animation:lmViso 11s ease-in-out infinite;pointer-events:none}' +
    '@keyframes lmViso{0%,100%{opacity:.05;transform:scale(1)}50%{opacity:.11;transform:scale(1.04)}86%{opacity:.06;transform:scale(1.02) translateX(0)}87%{opacity:.22;transform:scale(1.02) translateX(-12px);filter:grayscale(1) invert(1) contrast(2.4) brightness(.6)}88%{opacity:.06;transform:scale(1.02)}}' +
    '#liminal .stato{position:absolute;top:0;left:0;right:0;display:flex;justify-content:space-between;gap:12px;padding:14px 22px;font:10px Consolas,monospace;letter-spacing:.22em;text-transform:uppercase;color:#5b6370}' +
    '#liminal .stato b{font-weight:400;color:#c4211c}' +
    '#liminal .memoria{position:fixed;right:10px;top:50%;z-index:41;height:46vh;margin-top:-23vh;width:3px;background:rgba(255,255,255,.08);pointer-events:none}' +
    '#liminal .memoria i{position:absolute;left:0;right:0;bottom:0;height:0;background:#bdb6aa}' +
    '#liminal .memoria span{position:absolute;right:10px;bottom:0;writing-mode:vertical-rl;transform:rotate(180deg);font:9px Consolas,monospace;letter-spacing:.25em;color:#7d8590;text-transform:uppercase;white-space:nowrap}' +
    '#liminal .crollo{position:fixed;inset:0;z-index:60;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;overflow:hidden;text-align:center;padding:24px}' +
    '#liminal .crollo .faccia{position:absolute;inset:0;background:center/cover no-repeat;filter:grayscale(1) contrast(2.6) brightness(.7);opacity:0;mix-blend-mode:screen}' +
    '#liminal .crollo .faccia.on{opacity:.55;filter:grayscale(1) invert(1) contrast(3)}' +
    '#liminal .crollo b{position:relative;font:700 clamp(20px,4vw,40px) Consolas,monospace;color:#ff3b2b;letter-spacing:.06em;text-shadow:4px 0 rgba(255,0,40,.8),-4px 0 rgba(0,220,255,.7)}' +
    '#liminal .crollo-frase{position:relative;font:300 clamp(16px,2.4vw,24px) "Segoe UI",system-ui,sans-serif;color:#f1ece4;letter-spacing:.04em}' +
    '#liminal .crollo pre{position:relative;margin:0;font:11px/1.4 Consolas,monospace;color:#7d8590;text-align:left;max-width:92vw;overflow:hidden;white-space:pre-wrap;word-break:break-all;max-height:40vh}' +
    '#liminal .avviso{position:fixed;left:50%;bottom:26px;z-index:42;transform:translateX(-50%);font:11px Consolas,monospace;letter-spacing:.24em;text-transform:uppercase;color:#cfcac2;background:rgba(0,0,0,.7);border:1px solid rgba(255,255,255,.15);padding:9px 16px;animation:lmIn .4s;white-space:nowrap}' +
    '#liminal.lm-fuori .pops,#liminal.lm-fuori canvas.rumore,#liminal.lm-fuori canvas.scie,#liminal.lm-fuori .avviso{opacity:0!important;pointer-events:none!important;transition:opacity .25s}' +
    '@media (max-width:820px){#liminal .otto{grid-template-columns:repeat(2,minmax(0,1fr))}}' +
    '@media (max-width:600px){#liminal .stato span:last-child{display:none}#liminal .otto{grid-template-columns:1fr;gap:10px}#liminal .memoria{right:4px}#liminal .term{font-size:11.5px;padding:14px}#liminal section{padding:40px 16px}}';

  /* le frasi del corridoio: da «Anche i conigli hanno le ali» */
  var LIBRO = [
    'Chiudi gli occhi, ED.',
    'ED guardava il muro e si sentiva osservato.',
    'Il rumore del mondo spaventa i conigli.',
    'Prima o poi anche il muro sarà trasparente.',
    'Il buio può rapire solo se si può vedere.',
    'L\'occhio dei vostri passati vi osserva.',
    'La mattina uccide i conigli.',
    'Anche i conigli hanno le ali?'
  ];

  /* ============================================================
     IL SITO DENTRO LIMINAL: il sito classico e il sito desktop non
     cambiano pagina, si aprono a tutto schermo qui sopra (un iframe).
     Cosi' liminal.exe resta acceso sotto, e con lui la musica di
     sottofondo, che non si ferma mai: nemmeno tornando indietro.
     «Indietro» del browser (o del telefono) chiude il sito e torna
     alla scelta. Nell'indirizzo resta ?apri=classico / ?apri=desktop:
     ricaricando, si riapre li'.
     ============================================================ */
  var TITOLO = document.title, dentro = null;
  var DENTRO = { classico: 'sito.html', desktop: 'desktop/index.html?acceso' };
  function apriDentro(chi, storia) {
    if (dentro || !DENTRO[chi]) return;
    Array.prototype.forEach.call(L.querySelectorAll('.lm-schermo.va'), function (el) { el.click(); });   // lo spot si ferma
    var box = document.createElement('div'); box.id = 'lm-dentro';
    box.style.cssText = 'position:fixed;inset:0;z-index:2147483100;background:#000;opacity:0;transition:opacity .45s';
    var fr = document.createElement('iframe');
    fr.src = BASE + DENTRO[chi];
    fr.title = chi === 'desktop' ? 'sito desktop' : 'sito classico';
    fr.setAttribute('allow', 'autoplay; fullscreen; clipboard-write; encrypted-media; picture-in-picture; accelerometer; gyroscope');
    fr.setAttribute('allowfullscreen', '');
    fr.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;display:block;background:#000';
    box.appendChild(fr); document.body.appendChild(box);
    dentro = { box: box, fr: fr };
    var st = { lmDentro: chi }, url = location.pathname + '?apri=' + chi;
    try { if (storia === 'nuova') history.pushState(st, '', url); else if (storia === 'sostituisci') history.replaceState(st, '', url); } catch (e) { /* niente */ }
    L.style.transition = 'opacity .38s'; L.style.opacity = '0';
    function primo() {
      fr.removeEventListener('load', primo);
      box.style.opacity = '1';
      // sotto, liminal si spegne del tutto (niente animazioni che girano a vuoto)
      setTimeout(function () { if (dentro && dentro.box === box && L.parentNode) L.parentNode.removeChild(L); }, 480);
    }
    fr.addEventListener('load', primo);
    fr.addEventListener('load', function () { try { document.title = fr.contentDocument.title || TITOLO; fr.contentWindow.focus(); } catch (e) { /* niente */ } });
  }
  function chiudiDentro() {
    if (!dentro) return;
    var d = dentro; dentro = null;
    if (!L.parentNode) document.body.insertBefore(L, document.body.firstChild);
    L.style.opacity = '1'; document.title = TITOLO;
    scegli(); scatto();
    d.box.style.opacity = '0';
    setTimeout(function () { try { d.fr.src = 'about:blank'; } catch (e) { /* niente */ } d.box.remove(); }, 470);
  }
  addEventListener('popstate', function (e) {
    var chi = e.state && e.state.lmDentro;
    if (dentro && !chi) chiudiDentro();
    else if (!dentro && chi) apriDentro(chi);   // «avanti»: si riapre
  });
  window.LiminalDentro = { apri: function (chi) { apriDentro(chi, 'nuova'); }, chiudi: function () { if (dentro) history.back(); } };

  /* 1 · l'accensione (chi l'ha già vista in questa visita va dritto alla scelta) */
  var apri = (q.match(/[?&]apri=(classico|desktop)\b/) || [])[1];
  if (giaAcceso) { scegli(); if (apri) apriDentro(apri, 'sostituisci'); return; }
  if (apri) { try { history.replaceState(null, '', location.pathname); } catch (e) { /* niente */ } }
  var righe = [
    'liminal bios 0.9 · memoria ok',
    'monto /EB ...',
    'carico motore liminal ... 13% ... 13% ... 13% ... 13%',
    'cerco il corridoio ... <b>ED, dove sei finito?</b>',
    'controllo le porte ... 8 su 7',
    'conto i presenti ... 1 ... 2',
    '<b>qualcuno è già connesso</b>',
    'non è un problema',
    'avvio liminal.exe'
  ];
  var f = fase('<div class="logo">' + LOGO + '</div><div class="nome">liminal<i>.</i>exe</div>' + RUOTA + '<div class="log"></div><div class="piccolo">motore liminal</div>');
  var log = f.querySelector('.log'), i = 0, testo = '';
  var tl = setInterval(function () {
    if (i < righe.length) {
      testo += (i ? '\n' : '') + '> ' + righe[i++]; log.innerHTML = testo + ' <u>_</u>';
      // alla riga di chi è già connesso, per un fotogramma, c'è una faccia
      if (i === 7 && !calmo) {
        var v = document.createElement('div'); v.className = 'lampo';
        v.style.backgroundImage = 'url(' + BASE + 'liminal/artista.jpg)';
        L.appendChild(v); setTimeout(function () { v.remove(); }, 90);
      }
      return;
    }
    clearInterval(tl); setTimeout(accesso, 450);
  }, 280);

  /* ---- la presentazione: partito l'accesso, il video a tutto schermo (liminal/presentazione.mp4, 4 MB).
     Si precarica mentre si e' davanti all'accesso, e parte nello stesso gesto del click (cosi' ha il suono,
     anche sugli iPhone). Si salta tenendo premuto (un click o un tocco da soli non bastano); alla fine, o al salto, si arriva alla scelta.
     Se non parte in pochi secondi, o si risparmia traffico, si va dritti alla scelta. ---- */
  var VID = null;
  function risparmio() { try { return !!(navigator.connection && navigator.connection.saveData); } catch (e) { return false; } }
  function precarica() {
    if (VID || risparmio()) return;
    var v = document.createElement('video');
    v.preload = 'auto'; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
    v.src = BASE + 'liminal/presentazione.mp4?v=1';
    VID = v; try { v.load(); } catch (e) { /* niente */ }
  }
  /* il video, sbloccato nel gesto dell'«Accedi» (play muto e pausa): parte davvero dopo, dentro la pupilla */
  function sbloccaVideo() {
    var v = VID; if (!v || v.error) return;
    try { v.volume = 0; } catch (e) { /* niente */ }
    var pr = v.play();
    if (pr && pr.then) pr.then(function () { if (!v.__vero) { v.pause(); try { v.currentTime = 0; } catch (e) { /* niente */ } } }, function () { /* niente */ });
  }
  function presentazione(iride) {
    var v = VID; if (!v || v.error) return false;
    v.__vero = true;
    var touch2 = matchMedia('(pointer:coarse)').matches;
    var p = document.createElement('div'); p.className = 'pres attesa' + (iride ? ' iride on' : ''); p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'presentazione');
    var att = document.createElement('div'); att.className = 'pres-att'; att.textContent = 'caricamento';
    var lab = document.createElement('div'); lab.className = 'pres-salta'; lab.innerHTML = '<span>tieni premuto per saltare</span><i><u></u></i>';
    var riemp = lab.querySelector('u');
    var barra = document.createElement('div'); barra.className = 'pres-barra'; barra.innerHTML = '<i></i>';
    p.appendChild(v); p.appendChild(att); p.appendChild(lab); p.appendChild(barra);
    L.appendChild(p);
    var t0 = Date.now(), chiuso = false, partito = false, tAtt = 0;
    v.muted = false; v.volume = 1; v.controls = false; v.loop = false;
    try { if (v.currentTime > 0.05) v.currentTime = 0; } catch (e) { /* niente */ }
    // play() nello stesso gesto del click; se il browser non da' il suono, parte muto (si vede, e si puo' saltare)
    var pr = v.play();
    if (pr && pr.catch) pr.catch(function () { v.muted = true; var p2 = v.play(); if (p2 && p2.catch) p2.catch(function () { finisci(); }); });
    requestAnimationFrame(function () { p.classList.add('on'); });
    v.addEventListener('playing', function () { partito = true; clearTimeout(tAtt); p.classList.remove('attesa'); });
    v.addEventListener('waiting', function () { p.classList.add('attesa'); });
    v.addEventListener('ended', function () { finisci(); });
    v.addEventListener('error', function () { finisci(); });
    tAtt = setTimeout(function () { if (!partito) finisci(); }, 9000);   // rete lenta: non si blocca il sito
    (function giro() {
      if (chiuso) return;
      if (v.duration) barra.firstChild.style.transform = 'scaleX(' + Math.min(1, v.currentTime / v.duration).toFixed(4) + ')';
      requestAnimationFrame(giro);
    })();
    /* si salta TENENDO PREMUTO (mezzo secondo e poco piu'): un tocco per sbaglio non chiude il video.
       Col mouse o col dito su qualsiasi punto, o con un tasto qualsiasi; Esc salta subito. */
    var TENUTO = 700, premuto = false, inizio = 0;
    function giroTenuta() {
      if (!premuto || chiuso) return;
      var k = (performance.now() - inizio) / TENUTO;
      riemp.style.transform = 'scaleX(' + Math.min(1, k).toFixed(3) + ')';
      if (k >= 1) { finisci(); return; }
      requestAnimationFrame(giroTenuta);
    }
    function premi() { if (premuto || chiuso || Date.now() - t0 < 450) return; premuto = true; inizio = performance.now(); p.classList.add('tenendo'); giroTenuta(); }
    function rilascia() {
      if (!premuto) return; var corto = performance.now() - inizio < 250; premuto = false;
      p.classList.remove('tenendo'); riemp.style.transform = 'scaleX(0)';
      if (corto) { p.classList.add('tocco'); setTimeout(function () { p.classList.remove('tocco'); }, 1100); }   // un tocco corto: la scritta si accende, a ricordare di tenere premuto
    }
    function giu(e) { if (e.pointerType === 'mouse' && e.button !== 0) return; premi(); }
    function tastoGiu(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || Date.now() - t0 < 600) return;
      if (e.key === 'Escape') { e.preventDefault(); finisci(); return; }
      if (e.repeat) { e.preventDefault(); return; }
      e.preventDefault(); premi();
    }
    function tastoSu() { rilascia(); }
    p.addEventListener('pointerdown', giu);
    addEventListener('pointerup', rilascia); addEventListener('pointercancel', rilascia);
    p.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    p.addEventListener('dragstart', function (e) { e.preventDefault(); });
    addEventListener('keydown', tastoGiu, true); addEventListener('keyup', tastoSu, true);
    function finisci() {
      if (chiuso) return; chiuso = true; clearTimeout(tAtt); premuto = false;
      removeEventListener('keydown', tastoGiu, true); removeEventListener('keyup', tastoSu, true); removeEventListener('pointerup', rilascia); removeEventListener('pointercancel', rilascia);
      // l'audio cala in un attimo; la scelta si costruisce sotto e il video si dissolve sopra, con uno scatto
      var vol = 1, fo = setInterval(function () { vol -= 0.14; try { v.volume = Math.max(0, vol); } catch (e) { /* iPhone: il volume non si regola */ } if (vol <= 0) clearInterval(fo); }, 40);
      setTimeout(function () { try { v.pause(); } catch (e) { /* niente */ } }, 380);
      perturbante();
      p.classList.add('on', 'esce');
      setTimeout(function () { clearInterval(fo); p.remove(); try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) { /* niente */ } VID = null; }, 950);
    }
    return p;
  }

  /* dopo il video: l'avvio di liminal.exe (liminal/bocca.js), tre secondi e mezzo, poi la scelta */
  function perturbante() {
    sottofondo();
    if (window.LiminalBocca) window.LiminalBocca.avvio(L, scegli); else scegli();
  }

  /* 2 · l'accesso: la bocca di codice (liminal/bocca.js). Basta un click, o Invio:
     la bocca sorride, spalanca le fauci, dentro si apre un occhio e nella pupilla c'e' il video */
  function accesso() {
    // (il video non si precarica piu': ora e' nel monitor della stanza, e parte se lo premi)
    var d = new Date();
    var ora = d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
    var data = d.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
    L.innerHTML = GRANA;
    if (!window.LiminalBocca) { L.innerHTML = ''; perturbante(); return; }
    var bocca = window.LiminalBocca.monta(L, { base: BASE, ora: ora, data: data });
    var fatto = false;
    function entra() {
      if (fatto) return; fatto = true; removeEventListener('keydown', tasto);
      // la musica («Grubbed Host») parte qui, nel clic su ACCEDI: non aspetta la fine dell'animazione.
      // Dentro il gesto, cosi' anche il telefono la lascia suonare
      if (window.Sottofondo) window.Sottofondo.sblocca();
      sottofondo();
      // la bocca si fa nitida e si spalanca; dalla gola sale l'occhio, si apre, ci si entra
      // nella pupilla, e di la' c'e' il sito. Lo spot non parte qui: e' nello schermo con l'occhio
      bocca.apri({ iride: function () { return null; }, fine: function () { sottofondo(); scegli(); } });
    }
    bocca.accedi.addEventListener('click', entra);   // solo ACCEDI: il resto dello schermo muove la bocca
    function tasto(e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); entra(); } }
    addEventListener('keydown', tasto);
    if (matchMedia('(pointer:fine)').matches) setTimeout(function () { try { bocca.accedi.focus({ preventScroll: true }); } catch (e) { /* niente */ } }, 50);
  }

  /* la musica di sottofondo (sottofondo/sottofondo.js, «Grubbed Host»): parte col clic su ACCEDI
     (o qui, se si arriva alla scelta per un'altra strada; chiamarla due volte non fa niente),
     bassa, come in un videogioco; il tasto «suono» dell'inferno la spegne con il resto */
  function sottofondo() {
    var S = window.Sottofondo; if (!S) return;   // sottofondo/sottofondo.js, caricato da index.html
    var no = false; try { no = localStorage.getItem('liminal/suono') === '0'; } catch (e) { /* niente */ }
    S.muto(no); S.avvia();
  }

  function scegli() {
    sottofondo();
    if (!document.getElementById('lm-css2')) {
      var st2 = document.createElement('style'); st2.id = 'lm-css2'; st2.textContent = CSS2; document.head.appendChild(st2);
    }
    var co = '#bdb6aa', R = '#c4211c', B = '#e9e2d6';
    var ic = {
      // una pagina cucita, con un occhio nell'angolo
      classico: '<svg viewBox="0 0 48 48"><rect x="6" y="6" width="36" height="34" fill="none" stroke="' + co + '" stroke-width="2"/><path d="M6 13h36" stroke="' + co + '" stroke-width="2"/>' +
        '<path d="M11 20h20M11 26h24M11 32h14" stroke="' + co + '" stroke-width="1.5" stroke-dasharray="2 2"/><path d="M12 18v4M16 18v4M20 18v4M24 18v4M28 18v4" stroke="' + R + '" stroke-width="1"/>' +
        '<ellipse cx="35" cy="33" rx="4" ry="2" fill="' + B + '"/><circle cx="35" cy="33" r="1.1" fill="#000"/></svg>',
      // un controller che al posto dei tasti ha occhi
      gioco: '<svg viewBox="0 0 48 48"><path d="M10 15h28c5 0 8 5 8 11s-2 10-6 10c-3 0-5-4-8-6H16c-3 2-5 6-8 6-4 0-6-4-6-10s3-11 8-11z" fill="none" stroke="' + co + '" stroke-width="2"/>' +
        '<path d="M14 21v8M10 25h8" stroke="' + co + '" stroke-width="2"/><ellipse cx="31" cy="22" rx="2.6" ry="1.5" fill="' + B + '"/><circle cx="31" cy="22" r=".9" fill="#000"/>' +
        '<ellipse cx="36" cy="27" rx="2.6" ry="1.5" fill="' + B + '"/><circle cx="36.6" cy="27" r=".9" fill="#000"/><path d="M22 33l1 2 1-2 1 2 1-2" stroke="' + R + '" stroke-width="1" fill="none"/></svg>',
      // lo schermo con la collina, e la collina guarda
      desktop: '<svg viewBox="0 0 48 48"><rect x="4" y="6" width="40" height="28" fill="#0e2240" stroke="' + co + '" stroke-width="2"/><path d="M5 25c8-6 18-7 38-2v10H5z" fill="#1f4a17"/>' +
        '<ellipse cx="18" cy="29" rx="5" ry="2.1" fill="' + B + '"/><circle cx="18.6" cy="29" r="1.3" fill="#000"/><path d="M30 18v4" stroke="#000" stroke-width="1.6"/><circle cx="30" cy="17" r="1" fill="#000"/>' +
        '<path d="M17 42h14M24 34v8" stroke="' + co + '" stroke-width="2"/></svg>',
      // un cubo aperto, e dentro una porta con qualcuno
      tre: '<svg viewBox="0 0 48 48"><path d="M24 4l18 10v20L24 44 6 34V14z" fill="none" stroke="' + co + '" stroke-width="2"/><path d="M6 14l18 10 18-10M24 24v20" stroke="' + co + '" stroke-width="1.4" stroke-dasharray="3 2"/>' +
        '<path d="M28 27l7-4v12l-7 4z" fill="#000" stroke="' + R + '" stroke-width="1.4"/><circle cx="31.5" cy="30" r="1.1" fill="' + B + '"/><path d="M31.5 31.5v4" stroke="' + B + '" stroke-width="1"/></svg>',
      // una porta murata: mattoni, e una fessura
      murata: '<svg viewBox="0 0 48 48"><rect x="12" y="5" width="24" height="38" fill="none" stroke="' + R + '" stroke-width="2" stroke-dasharray="4 2"/><path d="M12 13h24M12 21h24M12 29h24M12 37h24M20 5v8M28 13v8M20 21v8M28 29v8" stroke="' + co + '" stroke-width="1" opacity=".6"/>' +
        '<ellipse cx="24" cy="25" rx="3" ry="1.3" fill="' + B + '"/><circle cx="24" cy="25" r=".8" fill="#000"/></svg>',
      errore: '<svg viewBox="0 0 48 48"><path d="M24 4L45 42H3z" fill="#2a0505" stroke="#ff2a1a" stroke-width="2.5"/><path d="M24 17v13" stroke="#ff3b2b" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="36" r="2.4" fill="#ff3b2b"/></svg>'
    };
    var PORTE = [
      { v: 'classico', n: 'Sito classico', d: 'l\'interfaccia del sito: le sezioni, i lavori, la radio', i: ic.classico },
      { v: 'gioco', n: 'Sito 2D', d: 'il gioco: il museo da attraversare a piedi', i: ic.gioco },
      { v: 'desktop', n: 'Sito desktop', d: 'Zona Larga: accesso ai file dell\'artista', i: ic.desktop },
      { v: 'tre', n: 'Sito 3D', d: 'il corridoio: ogni porta è una stanza', i: ic.tre }
    ];
    var FINTE = [
      { n: 'Sito 0D', d: 'non c\'è niente, ed è pieno' },
      { n: 'Uscita', d: 'non disponibile in questa versione' },
      { n: 'Sito di ieri', d: 'chiuso dall\'interno' },
      { n: '???', d: 'ti stava aspettando' }
    ];
    function porta(p, k) {
      return '<button type="button" class="scelta" data-v="' + p.v + '"><span class="cod">0' + (k + 1) + '</span>' + p.i + '<div><b>' + p.n + '</b><span>' + p.d + '</span></div></button>';
    }
    function finta(p, k) {
      return '<button type="button" class="scelta finta" data-f="' + k + '"><span class="cod">0' + (k + 5) + '</span>' + ic.murata + '<div><b>' + p.n + '</b><span>' + p.d + '</span></div></button>';
    }
    // le otto porte, mescolate: quattro vere e quattro no
    var otto = PORTE.map(porta).concat(FINTE.map(finta));
    var ordine = [4, 0, 1, 5, 6, 2, 3, 7].map(function (k) { return otto[k]; });

    var DIAG = [
      'memoria ......... ok',
      'disco ........... ok',
      'porte ........... <b>8 su 7</b>',
      'utenti connessi . 2  (tu, e un altro)',
      'artista.exe ..... <b>non risponde</b>',
      'corridoio ....... 14 m ... 31 m ... 77 m ... <b>continua</b>',
      'ultima modifica . 03:33 di domani',
      'finestre aperte . 1 (quella dietro di te)',
      'esito ........... <b>Chiudi gli occhi, ED.</b>'
    ];
    var TELAI = 16, telai = '';
    for (var t = 0; t < TELAI; t++) telai += '<div class="telaio"></div>';
    var titolo = 'Come vuoi entrare?'.split('').map(function (ch, k) {
      return ch === ' ' ? ' ' : '<span style="animation-delay:' + (k * 0.37 % 7).toFixed(2) + 's">' + ch + '</span>';
    }).join('');

    var touch0 = matchMedia('(pointer:coarse)').matches;
    L.classList.add('scorre');
    L.setAttribute('tabindex', '-1');
    L.innerHTML = GRANA +
      '<canvas class="rumore" aria-hidden="true"></canvas><canvas class="scie" aria-hidden="true"></canvas>' +
      '<div class="pops" aria-live="polite"></div>' +
      '<div class="memoria" aria-hidden="true"><i></i><span>memoria 13%</span></div>' +
      '<div class="pagina">' +
      /* 0 · le porte */
      '<section class="entra"><div class="viso" style="background-image:url(' + BASE + 'liminal/artista.jpg)"></div>' +
      '<div class="stato" aria-hidden="true"><span>liminal.exe · sessione <b>0333</b></span><span class="orolo">--:--</span><span>utenti: 2</span></div>' +
      '<div class="lm-cima">' +
      '<div class="lm-schermo" role="button" tabindex="0" aria-label="guarda lo spot"><div class="lm-occhio-box"></div>' +
      '<video playsinline webkit-playsinline preload="metadata"></video><span class="lm-spot">\u25B6 ' + (touch0 ? 'tocca' : 'clicca') + ' l\'occhio</span></div>' +
      '<div class="giu lm-giu" aria-hidden="true">clicca dove vuoi per scegliere<b>\u2193</b></div>' +
      '</div>' +
      '<div class="lm-porte">' +
      '<h1 class="titolo">' + titolo + '</h1><div class="sotto">non tutte le porte riportano qui</div>' +
      '<div class="scelte">' + PORTE.map(porta).join('') + '</div>' +
      '<div class="piccolo">liminal.exe · motore liminal</div>' +
      '</div>' +
      '</section>' +
      /* 1 · la diagnostica */
      '<section class="diag">' +
      '<div class="cpu">13%<small>artista.exe · processore</small></div>' +
      '<div class="term"><div class="tt"><span>liminal://<b>diagnostica</b></span><span>non interrompere</span></div>' +
      DIAG.map(function (r) { return '<p>&gt; ' + r + '</p>'; }).join('') + '</div>' +
      '</section>' +
      /* 2 · il corridoio */
      '<section class="corr"><div class="scena">' + telai + '<div class="fondo"><i></i></div>' +
      '<div class="fonte">da <i>anche i conigli hanno le ali</i></div><div class="scritta">' + LIBRO[0] + '</div><div class="metri">corridoio · <b>14</b> m</div></div></section>' +
      /* 3 · otto porte su sette */
      '<section class="porte8">' +
      '<div class="titolo" style="font-size:clamp(24px,4vw,40px)">Le porte sono otto. Erano sette.</div>' +
      '<div class="nota">quattro portano da qualche parte</div>' +
      '<div class="otto">' + ordine.join('') + '</div>' +
      '</section>' +
      /* 4 · il crollo */
      '<section class="fine"><div class="bloccato" role="alertdialog" aria-label="liminal.exe non risponde">' +
      '<div class="bt">liminal.exe <span>(Non risponde)</span></div>' +
      '<div class="bc"><b>liminal.exe non risponde</b>Se chiudi il programma, le informazioni non salvate andranno perse.<br><br><i style="color:#e9b2ac;font-style:normal">«Smetti di scappare, ED, spegni la luce.»</i></div>' +
      '<div class="bb"><button type="button" data-a="attendi">Attendi che risponda</button><button type="button" data-a="chiudi">Chiudi il programma</button></div>' +
      '</div></section>' +
      '</div>';

    var pagina = L.querySelector('.pagina');
    var rum = L.querySelector('canvas.rumore'), scie = L.querySelector('canvas.scie');
    var pops = L.querySelector('.pops'), mem = L.querySelector('.memoria i'), memT = L.querySelector('.memoria span');
    var cpu = L.querySelector('.cpu'), righeDiag = L.querySelectorAll('.term p');
    var corr = L.querySelector('.corr'), elTelai = L.querySelectorAll('.telaio'), scritta = L.querySelector('.scritta'), metri = L.querySelector('.metri b');
    var diag = L.querySelector('.diag'), entraSez = L.querySelector('section.entra');
    var pupilla = L.querySelector('.logo.grande .lm-pupilla'), occhio = L.querySelector('.logo.grande .lm-occhio');
    var titoloOrig = document.title;
    var piccolo = matchMedia('(max-width:600px)').matches;
    var touch = matchMedia('(pointer:coarse)').matches;
    var inferno = null;

    /* ---- la scelta: le porte vere aprono, le finte si murano ---- */
    L.addEventListener('click', function (e) {
      var b = e.target.closest('.scelta');
      if (b) {
        if (b.dataset.f != null) {
          b.classList.remove('murata'); void b.offsetWidth; b.classList.add('murata');
          finestra(['Il muro sembra più alto e lui rimane sempre sopra.', 'Apri gli occhi e smettila di sussurrare.', 'Non ti lascerò solo con loro.', 'Sei tu il mio coniglio?'][b.dataset.f], true);
          return;
        }
        vai(b.dataset.v); return;
      }
      var a = e.target.closest('[data-a]');
      if (a) { a.dataset.a === 'chiudi' ? crollo() : attendi(a); return; }
      // un clic in un punto qualsiasi (non sull'occhio, non su un tasto): si scende alle porte
      if (!e.target.closest('button,a,input,.pop,.lm-schermo,.inf-suono,.crollo')) allePorte();
    });
    /* LE PORTE: dove scendere per scegliere. Sul computer la prima schermata e' solo l'occhio;
       un clic altrove, o la fine dello spot (anche saltato), porta qui */
    function dovePorte() {
      var lp = L.querySelector('.lm-porte'); if (!lp) return 0;
      var vh = L.clientHeight, r = lp.getBoundingClientRect(), r0 = L.getBoundingClientRect();
      var top = L.scrollTop + r.top - r0.top;
      // il blocco delle porte al centro dello schermo (se ci sta), mai piu' su dell'inizio del blocco
      return Math.max(0, Math.round(top - Math.max(0, (vh - lp.offsetHeight) / 2)));
    }
    function allePorte(subito) {
      var dove = dovePorte();
      if (Math.abs(L.scrollTop - dove) < 8 || L.scrollTop > dove + 8) return;   // gia' li', o piu' giu'
      L.scrollTo({ top: dove, behavior: subito || calmo ? 'auto' : 'smooth' });
      var p = L.querySelector('.lm-porte .scelta');
      if (p && !touch) setTimeout(function () { try { p.focus({ preventScroll: true }); } catch (er) { /* niente */ } }, subito ? 0 : 700);
    }
    function vai(v) {
      if (inferno) inferno.ferma();
      try { sessionStorage.setItem(CHIAVE, '1'); } catch (er) { /* niente */ }
      document.title = titoloOrig;
      if (v === 'gioco') { location.href = BASE + 'museo.html'; return; }
      if (v === 'tre') { location.href = BASE + 'radio-kaoss.html?stanza=corridoio'; return; }
      // il sito classico e il desktop: si aprono qui sopra, senza cambiare pagina (la musica continua)
      apriDentro(v === 'desktop' ? 'desktop' : 'classico', 'nuova');
    }

    /* ---- le finestre d'errore ---- */
    var fraseOra = 0;
    var FRASI = [
      'Ogni giorno più buio.',
      'ED, dove sei finito?',
      'Il muro rumoroso invade la stanza, piega il silenzio.',
      'Sei solo un coniglio spaventato dal mondo.',
      'Notte fonda, la sentenza bussa alla porta.',
      'Non senti il mondo gridare?',
      'Smetti di scappare, ED, spegni la luce.',
      'Bisogna tenere gli occhi aperti.',
      'Tra le pozzanghere ho perso l\'ombra.',
      'Cammino nel buio, non so chi incontrare.',
      'L\'urlo del folle spalanca la via del non ritorno.',
      'Un rifugio, c\'è bisogno di un rifugio.',
      'Lui mi guarda da sopra.',
      'Nessuno deve vedermi in questo stato.',
      'La sveglia uccide i conigli.',
      'Quanti conigli ancora devono morire prima di spiccare il volo?'
    ];
    var MAXPOP = piccolo ? 5 : 12, nf = 0;
    function finestra(testo, subito) {
      if (pops.children.length >= MAXPOP + 4) pops.firstChild.remove();
      var w = document.createElement('div'); w.className = 'pop';
      var vw = innerWidth, vh = innerHeight, larg = Math.min(300, vw * 0.84);
      var x = Math.random() * Math.max(8, vw - larg - 16) + 8;
      // sul computer le finestre si ammucchiano ai lati: le porte vere, al centro, restano libere
      if (!subito && vw > 900) x = Math.random() < 0.5 ? Math.random() * vw * 0.12 : vw - larg - Math.random() * vw * 0.12 - 8;
      w.style.left = Math.round(x) + 'px';
      w.style.top = Math.round(Math.random() * Math.max(8, vh - 170) + 8) + 'px';
      w.innerHTML = '<div class="pt"><span>liminal.exe</span><button type="button" aria-label="chiudi">×</button></div>' +
        '<div class="pc">' + ic.errore + '<span>' + (testo || FRASI[nf % FRASI.length]) + '</span></div>' +
        '<div class="pb"><button type="button">OK</button></div>';
      nf++;
      w.dataset.auto = subito ? '0' : '1';
      pops.appendChild(w);
      return w;
    }
    pops.addEventListener('click', function (e) {
      if (!e.target.closest('button')) return;
      var w = e.target.closest('.pop'); if (!w) return;
      w.remove();
      // quando è molto guasto, chiuderne una ne apre due
      if (C > 0.72 && Math.random() < 0.7) { finestra(); if (Math.random() < 0.5) finestra(); }
    });
    // si trascinano per la barra del titolo
    var presa = null;
    pops.addEventListener('pointerdown', function (e) {
      var bar = e.target.closest('.pt'); if (!bar || e.target.closest('button')) return;
      var w = bar.parentNode; pops.appendChild(w);
      presa = { w: w, dx: e.clientX - w.offsetLeft, dy: e.clientY - w.offsetTop };
      e.preventDefault();
    });
    addEventListener('pointermove', function (e) {
      if (presa) { presa.w.style.left = (e.clientX - presa.dx) + 'px'; presa.w.style.top = (e.clientY - presa.dy) + 'px'; }
    });
    addEventListener('pointerup', function () { presa = null; });

    function regolaFinestre() {
      var vuole = C < 0.18 ? 0 : Math.floor((C - 0.18) / 0.82 * MAXPOP) + 1;
      var auto = pops.querySelectorAll('.pop[data-auto="1"]');
      if (auto.length < vuole && (!regolaFinestre.ult || Date.now() - regolaFinestre.ult > 140)) {
        regolaFinestre.ult = Date.now(); finestra();
      } else if (auto.length > vuole) auto[auto.length - 1].remove();
    }

    /* ---- il rumore: righe strappate, blocchi, la faccia ---- */
    var faccia = new Image(); faccia.src = BASE + 'liminal/artista.jpg';
    var rx = rum.getContext('2d'), RW = 0, RH = 0;
    var sx = scie.getContext('2d'), DPR = Math.min(2, window.devicePixelRatio || 1);
    function misura() {
      RW = rum.width = Math.ceil(innerWidth / 5); RH = rum.height = Math.ceil(innerHeight / 5);
      scie.width = innerWidth * DPR; scie.height = innerHeight * DPR;
      sx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    misura(); addEventListener('resize', function () { misura(); aggiorna(); });
    var ultimo = 0;
    function disturbo(ora) {
      if (!document.body.contains(L)) return;
      requestAnimationFrame(disturbo);
      if (document.hidden || calmo || ora - ultimo < 55) return;
      ultimo = ora;
      // le scie del cursore svaniscono: piano quando è guasto, subito quando è sano
      sx.globalCompositeOperation = 'destination-out';
      sx.fillStyle = 'rgba(0,0,0,' + (0.04 + (1 - C) * 0.5) + ')';
      sx.fillRect(0, 0, innerWidth, innerHeight);
      sx.globalCompositeOperation = 'source-over';
      if (C < 0.03) { rum.style.opacity = 0; return; }
      rum.style.opacity = Math.min(0.9, C * 1.05);
      rx.clearRect(0, 0, RW, RH);
      var n = Math.floor(2 + C * 26), k, y, h;
      for (k = 0; k < n; k++) {
        y = Math.random() * RH; h = 1 + Math.random() * (1 + C * 5);
        rx.fillStyle = Math.random() < 0.3 ? 'rgba(196,33,28,' + (0.3 + C * 0.5) + ')' : 'rgba(' + (Math.random() < 0.5 ? '0,220,255' : '233,226,214') + ',' + (0.08 + C * 0.3) + ')';
        rx.fillRect(Math.random() * RW * 0.3 - 10, y, RW * (0.4 + Math.random()), h);
      }
      // blocchi di dati rotti
      for (k = 0; k < C * 14; k++) {
        rx.fillStyle = 'rgba(255,255,255,' + Math.random() * 0.25 * C + ')';
        rx.fillRect(Math.random() * RW, Math.random() * RH, 2 + Math.random() * 14, 1 + Math.random() * 6);
      }
      // ogni tanto, quando è molto guasto, la faccia
      if (C > 0.55 && faccia.complete && Math.random() < (C - 0.5) * 0.18) {
        var lato = Math.min(RW, RH) * (0.5 + Math.random() * 0.7);
        rx.globalAlpha = 0.35 + Math.random() * 0.4;
        rx.imageSmoothingEnabled = false;
        rx.drawImage(faccia, (RW - lato) / 2 + (Math.random() - 0.5) * 20, (RH - lato) / 2, lato, lato);
        rx.globalAlpha = 1;
      }
    }
    requestAnimationFrame(disturbo);

    /* il cursore lascia la scia, come un computer che non ridisegna più */
    function freccia(x, y) {
      sx.beginPath(); sx.moveTo(x, y); sx.lineTo(x, y + 17); sx.lineTo(x + 4.5, y + 13); sx.lineTo(x + 7.5, y + 20); sx.lineTo(x + 10, y + 19); sx.lineTo(x + 7, y + 12); sx.lineTo(x + 12.5, y + 12); sx.closePath();
      sx.fillStyle = '#fff'; sx.fill(); sx.strokeStyle = '#000'; sx.lineWidth = 1; sx.stroke();
    }
    var mx = innerWidth / 2, my = innerHeight / 2, ultScia = 0;
    L.addEventListener('pointermove', function (e) {
      mx = e.clientX; my = e.clientY;
      occhioSegue();
      if (e.pointerType !== 'mouse' || calmo || C < 0.32) return;
      var ora = performance.now(); if (ora - ultScia < 16) return; ultScia = ora;
      freccia(mx, my);
    });
    function occhioSegue() {
      if (!pupilla) return;
      var r = pupilla.ownerSVGElement.getBoundingClientRect();
      var cx = r.left + r.width * 38 / 64, cy = r.top + r.height * 30 / 64;
      var a = Math.atan2(my - cy, mx - cx), d = Math.min(1, Math.hypot(mx - cx, my - cy) / 300);
      pupilla.setAttribute('cx', (38 + Math.cos(a) * 3 * d).toFixed(2));
      pupilla.setAttribute('cy', (30 + Math.sin(a) * 1 * d).toFixed(2));
    }

    /* ---- lo scorrimento comanda tutto ---- */
    function lim(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
    var inCoda = false;
    L.addEventListener('scroll', function () { if (!inCoda) { inCoda = true; requestAnimationFrame(aggiorna); } }, { passive: true });
    function aggiorna() {
      inCoda = false;
      var top = L.scrollTop, vh = L.clientHeight, max = L.scrollHeight - vh;
      var ini = Math.max(vh * 0.35, entraSez.offsetHeight - vh * 0.65);   // il guasto comincia oltre le porte
      C = lim((top - ini) / Math.max(1, max - ini));
      if (inferno) inferno.scorri(top, C);
      pagina.style.setProperty('--c', C.toFixed(3));
      mem.style.height = (C * 100) + '%';
      mem.style.background = C > 0.6 ? '#c4211c' : '#bdb6aa';
      memT.textContent = 'memoria ' + Math.round(13 + C * 87) + '%';
      // la diagnostica si scrive scendendo
      var pd = lim((top - diag.offsetTop + vh * 0.75) / (diag.offsetHeight * 0.8));
      var on = Math.ceil(pd * righeDiag.length);
      for (var k = 0; k < righeDiag.length; k++) righeDiag[k].classList.toggle('on', k < on);
      var v = Math.round(13 + Math.pow(lim((top - diag.offsetTop + vh) / (corr.offsetTop + corr.offsetHeight - diag.offsetTop)), 2.2) * 9986);
      cpu.firstChild.nodeValue = v + '%';
      cpu.classList.toggle('rossa', v > 100);
      // il corridoio: i telai vengono incontro, uno dopo l'altro
      var pc = lim((top - corr.offsetTop) / (corr.offsetHeight - vh));
      for (k = 0; k < elTelai.length; k++) {
        var z = ((k / elTelai.length) + pc * 2.5) % 1;
        var s = 0.04 + Math.pow(z, 3.2) * 7;
        elTelai[k].style.transform = 'scale(' + s.toFixed(4) + ') rotate(' + ((C > 0.4 ? (k % 2 ? 1 : -1) * (C - 0.4) * 8 * z : 0)).toFixed(2) + 'deg)';
        elTelai[k].style.opacity = z > 0.9 ? ((1 - z) * 10).toFixed(2) : Math.min(1, z * 2.5).toFixed(2);
      }
      // le frasi del libro, una dopo l'altra, mentre il corridoio si allunga
      var nf2 = Math.min(LIBRO.length - 1, Math.floor(pc * LIBRO.length));
      if (nf2 !== fraseOra) {
        fraseOra = nf2;
        scritta.classList.add('cambia');
        clearTimeout(aggiorna.tf);
        aggiorna.tf = setTimeout(function () { scritta.textContent = LIBRO[fraseOra]; scritta.classList.remove('cambia'); }, 230);
      }
      scritta.style.letterSpacing = (pc * 0.12).toFixed(3) + 'em';
      scritta.style.transform = 'scaleY(' + (1 + pc * 0.7).toFixed(3) + ')';
      metri.textContent = Math.round(14 + Math.pow(pc, 2.4) * 9000).toLocaleString('it-IT');
      // il titolo della scheda
      document.title = C > 0.78 ? 'liminal.exe (Non risponde)' : C > 0.5 ? 'liminal.exe — errore' : titoloOrig;
      regolaFinestre();
      // davanti alle otto porte le finestre si fanno da parte (sul telefono coprirebbero tutto)
      var p8 = L.querySelector('.porte8');
      var davanti = innerWidth <= 900 && p8.offsetTop - top < vh * 0.6 && p8.offsetTop + p8.offsetHeight - top > vh * 0.4;
      // e davanti alla finestra finale, che si deve poter premere
      var fin = L.querySelector('.fine');
      if (fin.offsetTop - top < vh * 0.7) davanti = true;
      pops.classList.toggle('via', davanti);
      if (C > 0.18 && pops.querySelectorAll('.pop[data-auto="1"]').length < (C < 0.18 ? 0 : Math.floor((C - 0.18) / 0.82 * MAXPOP) + 1)) {
        setTimeout(aggiorna, 150);   // ne mancano ancora: arrivano una dopo l'altra
      }
    }
    aggiorna();

    /* ---- in fondo: attendere, o chiudere ---- */
    function avviso(t) {
      var a = document.createElement('div'); a.className = 'avviso'; a.textContent = t; L.appendChild(a);
      setTimeout(function () { a.remove(); }, 3200);
    }
    function daCapo(t) {
      pops.innerHTML = ''; sx.clearRect(0, 0, innerWidth, innerHeight);
      L.scrollTop = 0; aggiorna();
      document.title = titoloOrig;
      if (t) avviso(t);
      var p = L.querySelector('.scelta'); if (p && !touch) p.focus({ preventScroll: true });
    }
    function attendi(b) {
      b.disabled = true; b.textContent = 'attendo ...';
      setTimeout(function () { b.textContent = 'attendo ... ancora'; }, 900);
      setTimeout(function () {
        b.disabled = false; b.textContent = 'Attendi che risponda';
        L.scrollTo({ top: 0, behavior: calmo ? 'auto' : 'smooth' });
        setTimeout(function () { daCapo('Ma continuo a guardare avanti.'); }, calmo ? 0 : 900);
      }, 2000);
    }
    function crollo() {
      var c = document.createElement('div'); c.className = 'crollo'; c.setAttribute('role', 'alert');
      c.innerHTML = '<div class="faccia" style="background-image:url(' + BASE + 'liminal/artista.jpg)"></div><b>liminal.exe ha smesso di funzionare</b><div class="crollo-frase">La mattina uccide i conigli.</div><pre></pre>';
      L.appendChild(c);
      var pre = c.querySelector('pre'), fa = c.querySelector('.faccia'), giri = 0, hex = '0123456789ABCDEF';
      var tm = setInterval(function () {
        var s = '';
        for (var k = 0; k < 6; k++) {
          s += '0x' + Array.apply(null, Array(8)).map(function () { return hex[Math.random() * 16 | 0]; }).join('') + '  ';
          s += ['ED.exe', 'coniglio.dll', 'muro.sys', 'charles.ini', 'veglia.tmp', 'ali.jpg'][Math.random() * 6 | 0] + '  ';
        }
        pre.textContent = (s + '\n' + pre.textContent).slice(0, 2400);
        fa.classList.toggle('on', !calmo && Math.random() < 0.22);
        if (++giri > 26) {
          clearInterval(tm); c.remove();
          daCapo('Apro la porta e respiro.');
        }
      }, 85);
    }

    // l'orologio in alto: giusto, quasi sempre
    var orolo = L.querySelector('.orolo');
    (function tic() {
      if (!document.body.contains(orolo)) return;
      var o = new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      orolo.textContent = Math.random() < 0.06 + C * 0.3 ? '03:33:33' : o;
      setTimeout(tic, 1000);
    })();

    var primo = L.querySelector('.scelta'); if (primo && matchMedia('(pointer:fine)').matches) primo.focus({ preventScroll: true });

    /* ---- LO SCHERMO CON L'OCCHIO: niente stanza, niente 3D. Un solo schermo, in cima alla
       scelta: dentro c'e' l'occhio di codice (liminal/bocca.js, in piccolo). Lo premi: la
       pupilla si allarga e dentro parte lo spot (liminal/presentazione.mp4), con l'audio.
       Lo premi di nuovo e si ferma; finito, torna l'occhio ---- */
    var monitor = schermo(L.querySelector('.lm-schermo'), function () { allePorte(true); });

    /* ---- L'OCCHIO PIANGE CODICE: fili sottilissimi dal bordo basso dell'iride, giu' per il sito, e in fondo le impiccate ---- */
    inchiostro(entraSez, L.querySelector('.lm-schermo'), function () { return monitor && monitor.occhio(); });

    /* ---- l'inferno dietro lo schermo (liminal/inferno.js): la camera si allontana e il
       monitor e' su un banco, in una cattedrale di server che brucia. Inquadratura ferma:
       niente 3D, niente giroscopio. Si carica dopo, a parte ---- */
    if (!calmo) {
      var si = document.createElement('script'); si.src = BASE + 'liminal/inferno.js?v=9';
      si.onload = function () {
        if (!window.LiminalInferno || !document.body.contains(L)) return;
        inferno = LiminalInferno.avvia({ L: L, sezione: L.querySelector('section.entra'), base: BASE, daCapo: function () { daCapo(); } });
        if (inferno) inferno.scorri(L.scrollTop, C);
      };
      document.head.appendChild(si);
    }
  }

  /* ============================================================
     L'INCHIOSTRO DI CODICE. L'occhio piange codice: dal bordo di
     sotto dell'iride (dove la palpebra la taglia, e segue lo sguardo)
     partono tanti fili sottilissimi, sparsi su tutta la larghezza
     dell'iride. Ogni filo e' una colonna di simboli, niente gocce:
     cola giu' sull'occhio, esce dallo schermo e scende per il sito a
     ventaglio, a scatti, e dentro il codice scorre. Dove il filo
     finisce, il codice si raccoglie in una sagoma impiccata, fatta
     anche lei di simboli, che cala con uno strattone e dondola. Poi
     il filo si svuota dall'alto e la sagoma si sfalda.
     Sopra il monitor, sotto le scritte e le porte (che si leggono).
     ============================================================ */
  function inchiostro(sez, scr, occhioDi) {
    if (!sez || !scr || calmo) return;
    var cv = document.createElement('canvas');
    cv.className = 'lm-inchiostro'; cv.setAttribute('aria-hidden', 'true');
    sez.appendChild(cv);
    var x = cv.getContext('2d');
    var W = 0, H = 0, dpr = 1, fili = [], sporco = null, nati = 0;
    var DURA = 46;   // secondi: quanto resta un filo finito, con la sua impiccata, prima di sparire del tutto
    var FONT = 'Consolas,"Lucida Console","Courier New",monospace';
    var GLIFI = '0100110101101010011101ABCDEF0123456789<>/\\|=+*#%{}[]:;$&';
    var VERDE = ['#4fd36a', '#6cf084', '#8dff8a', '#b6ffb0'], ROSSO = '#ff3c46', BIANCO = '#f2fff0';
    var vY0 = 0, vY1 = 1e9, T = 0;
    var tel = !matchMedia('(pointer:fine)').matches || innerWidth < 700;
    var MAXV = tel ? 9 : 18, MAXT = tel ? 18 : 34;   // fili che colano insieme; fili in tutto (con le impiccate)
    function caso(n) { var v = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); }
    function glifo(n) { return GLIFI.charAt(Math.floor(caso(n) * GLIFI.length)); }
    function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    // ogni simbolo, di ogni colore e misura, si scrive una volta in un francobollo e poi si stampa
    // (stampare un'immagine costa molto meno che scrivere un testo, e i simboli sono migliaia)
    var SPR = {}, sprDpr = 0, nSPR = 0;
    function francobollo(ch, col, fs, k) {
      var key = k + '|' + fs + col + ch, s = SPR[key];
      if (!s) {
        if (++nSPR > 6000) { SPR = {}; nSPR = 0; }
        var w = Math.ceil(fs * 0.8 * k) + 2, h = Math.ceil(fs * 1.25 * k) + 2;
        var c = document.createElement('canvas'); c.width = w; c.height = h;
        var g = c.getContext('2d');
        g.font = '700 ' + (fs * k).toFixed(2) + 'px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = col; g.fillText(ch, w / 2, h / 2);
        s = SPR[key] = { c: c, w: w / k, h: h / k };
      }
      return s;
    }
    function segno(ch, col, fs, px, py) {
      var s = francobollo(ch, col, fs, dpr);
      x.drawImage(s.c, px - s.w / 2, py - s.h / 2, s.w, s.h);
    }
    function misura() {
      var w = sez.offsetWidth, h = sez.offsetHeight;
      if (w === W && h === H) return;
      W = w; H = h;
      dpr = Math.min(window.devicePixelRatio || 1, W * H > 1500000 ? 1.25 : 1.75);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      sporco = null;
      if (dpr !== sprDpr) { SPR = {}; nSPR = 0; sprDpr = dpr; }
    }
    // dove sta un elemento dentro la sezione, in misure di pagina (non cambia con lo zoom dell'inferno)
    function dove(el) {
      var l = 0, t = 0;
      while (el && el !== sez) { l += el.offsetLeft; t += el.offsetTop; el = el.offsetParent; }
      return el === sez ? { x: l, y: t } : null;
    }
    // il punto da cui cola il filo u (da -1 a 1 sull'iride), in misure della sezione
    function radice(o, p, u) {
      var r = o.iride ? o.iride(u) : o.lacrima();
      return { x: p.x + scr.clientLeft + r.x, y: p.y + scr.clientTop + r.y, A: r.A || 60, chiuso: r.chiuso };
    }

    /* ---- LA SAGOMA: un impiccato disegnato una volta sola in una maschera, poi letto a caselle.
       Ogni casella piena diventa un simbolo; quelle sul contorno si accendono di piu'.
       Unita': l'origine e' in cima al cappio, y in giu'; e' alta ~110 ---- */
    var SAG = null, CEL = 3.2, CEL2 = 1.9;   // la casella di dentro, e quella piu' fitta del contorno
    function sagoma() {
      if (SAG) return SAG;
      var X0 = -22, Y0 = -2, LW = 44, LH = 112, U = 6;
      var m = document.createElement('canvas'); m.width = LW * U; m.height = LH * U;
      var c = m.getContext('2d');
      c.setTransform(U, 0, 0, U, -X0 * U, -Y0 * U);
      c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineJoin = 'round';
      // la corda che scende dal filo fino al nodo, dietro l'orecchio, e il cappio stretto al collo
      c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(0, -2); c.quadraticCurveTo(-1.6, 6, -5.6, 12.6); c.stroke();
      c.beginPath(); c.ellipse(-5.4, 13.6, 1.9, 2.5, 0.3, 0, Math.PI * 2); c.fill();   // il nodo
      // la testa, piegata via dal nodo, il mento sul petto
      c.save(); c.translate(2.2, 10.4); c.rotate(0.46);
      c.beginPath(); c.ellipse(0, 0, 6.4, 7.8, 0, 0, Math.PI * 2); c.fill(); c.restore();
      // il collo, lungo e tirato, col cappio
      c.beginPath(); c.moveTo(-1.9, 16.5); c.lineTo(3.1, 17.4); c.lineTo(2.9, 24); c.lineTo(-2.3, 24); c.closePath(); c.fill();
      c.lineWidth = 1.5;
      c.beginPath(); c.ellipse(0.4, 19.4, 4.6, 1.7, -0.3, 0, Math.PI * 2); c.stroke();
      // il busto e le gambe, in un pezzo: le spalle cadenti, i fianchi, le gambe a penzoloni, i piedi a punta
      c.beginPath();
      c.moveTo(-2.4, 22.6);
      c.quadraticCurveTo(-9.6, 23.4, -12.6, 27);
      c.quadraticCurveTo(-13.6, 30, -12.6, 34);
      c.quadraticCurveTo(-10.6, 45, -9.2, 54);
      c.quadraticCurveTo(-10.4, 59, -9.8, 63);
      c.quadraticCurveTo(-8.8, 79, -7.6, 93);
      c.quadraticCurveTo(-8.2, 99, -6.6, 106.5);
      c.quadraticCurveTo(-5.4, 108.2, -4.1, 106);
      c.quadraticCurveTo(-3.4, 99.5, -3.2, 93.5);
      c.quadraticCurveTo(-1.8, 79, -1.2, 66.5);
      c.quadraticCurveTo(0, 64.8, 1.2, 66.5);
      c.quadraticCurveTo(2.2, 78.5, 3.6, 92);
      c.quadraticCurveTo(3.9, 98, 4.6, 104.5);
      c.quadraticCurveTo(5.9, 106.2, 7.1, 104);
      c.quadraticCurveTo(8.4, 98, 7.9, 92);
      c.quadraticCurveTo(9, 78.5, 9.9, 63);
      c.quadraticCurveTo(10.6, 59, 9.5, 54);
      c.quadraticCurveTo(11.2, 45, 12.9, 34);
      c.quadraticCurveTo(13.8, 30, 12.8, 27);
      c.quadraticCurveTo(9.8, 23.4, 2.9, 22.6);
      c.closePath(); c.fill();
      // le braccia lungo i fianchi, staccate dal busto (si vede il buio in mezzo), e le mani a penzoloni
      c.beginPath(); c.moveTo(-13.4, 27.5); c.quadraticCurveTo(-18.6, 41, -17.6, 55); c.quadraticCurveTo(-17.5, 61, -17, 64.5);
      c.lineTo(-14.6, 64.5); c.quadraticCurveTo(-14.9, 57, -15, 51); c.quadraticCurveTo(-15, 41, -12.4, 33); c.closePath(); c.fill();
      c.beginPath(); c.ellipse(-15.9, 67.4, 2.1, 3.6, 0.08, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.moveTo(13.6, 27.5); c.quadraticCurveTo(18.4, 41, 17.8, 55); c.quadraticCurveTo(18, 61, 17.4, 64);
      c.lineTo(15, 64); c.quadraticCurveTo(15.2, 57, 15.2, 51); c.quadraticCurveTo(15.1, 41, 12.6, 33); c.closePath(); c.fill();
      c.beginPath(); c.ellipse(16.3, 67, 2.1, 3.6, -0.1, 0, Math.PI * 2); c.fill();
      // la lettura a caselle: quanto e' piena ognuna
      var d = c.getImageData(0, 0, m.width, m.height).data;
      function griglia(cel) {
        var nq = Math.floor(LW / cel), nr = Math.floor(LH / cel), cov = new Float32Array(nq * nr), lato = cel * U;
        for (var r = 0; r < nr; r++) for (var q = 0; q < nq; q++) {
          var s = 0, n = 0;
          for (var yy = Math.floor(r * lato); yy < Math.floor((r + 1) * lato); yy++) for (var xx = Math.floor(q * lato); xx < Math.floor((q + 1) * lato); xx++) { s += d[(yy * m.width + xx) * 4 + 3]; n++; }
          cov[r * nq + q] = s / (n * 255);
        }
        return { nq: nq, nr: nr, cov: cov, v: function (q, r) { return q < 0 || r < 0 || q >= nq || r >= nr ? 0 : cov[r * nq + q]; } };
      }
      // dentro: le caselle ben piene, un simbolo ciascuna, fioco
      var g1 = griglia(CEL), celle = [], q, r;
      for (r = 0; r < g1.nr; r++) for (q = 0; q < g1.nq; q++) {
        var c1 = g1.v(q, r); if (c1 < 0.55) continue;
        celle.push({ x: X0 + (q + 0.5) * CEL, y: Y0 + (r + 0.5) * CEL, c: c1, r: r, h: caso(q * 31.7 + r * 7.3), h2: caso(q * 3.1 + r * 17.9 + 5) });
      }
      // il contorno: caselle piccole a cavallo del bordo, simboli fitti e accesi: e' lui che disegna la figura
      var g2 = griglia(CEL2), orlo = [];
      for (r = 0; r < g2.nr; r++) for (q = 0; q < g2.nq; q++) {
        var c2 = g2.v(q, r); if (c2 < 0.12) continue;
        var vuoto = Math.min(g2.v(q - 1, r), g2.v(q + 1, r), g2.v(q, r - 1), g2.v(q, r + 1));
        if (c2 > 0.88 && vuoto > 0.12) continue;
        var cx0 = X0 + (q + 0.5) * CEL2;
        // da che parte guarda il bordo: a destra prende il rosso dello schermo
        var dx = g2.v(q + 1, r) - g2.v(q - 1, r);
        orlo.push({ x: cx0, y: Y0 + (r + 0.5) * CEL2, c: Math.min(1, c2 * 1.6), r: r, destra: dx < -0.1 || (dx < 0.1 && cx0 > 2), h: caso(q * 13.1 + r * 3.7 + 2), h2: caso(q * 7.7 + r * 11.3 + 9) });
      }
      SAG = { celle: celle, orlo: orlo, X0: X0, Y0: Y0, LW: LW, LH: LH };
      return SAG;
    }
    /* la sagoma di un filo, scritta in un suo foglio (si riscrive poche volte al secondo: il codice
       dentro cambia). forma: quanta se n'e' raccolta (0..1, dall'alto in giu'); sfalda: quanta se ne perde */
    function scriviSagoma(f, forma, sfalda) {
      var S = sagoma(), pr = Math.min(2, dpr) * f.sc, i, e, quota, soglia, nuova, ch, sp;
      var tutta = forma >= 1 && sfalda <= 0;
      if (!f.img) {
        f.img = document.createElement('canvas');
        f.img.width = Math.ceil(S.LW * pr); f.img.height = Math.ceil(S.LH * pr);
        f.ix = f.img.getContext('2d');
        // il nero della sagoma intera, una volta sola: dietro il codice, la stacca da quello che ha dietro
        f.fondo = document.createElement('canvas'); f.fondo.width = f.img.width; f.fondo.height = f.img.height;
        var fc = f.fondo.getContext('2d'); fc.fillStyle = '#000'; fc.globalAlpha = 0.9;
        for (i = 0; i < S.celle.length; i++) { e = S.celle[i]; fc.fillRect((e.x - S.X0 - CEL * 0.55) * pr, (e.y - S.Y0 - CEL * 0.55) * pr, CEL * 1.1 * pr, CEL * 1.1 * pr); }
      }
      var c = f.ix;
      c.globalAlpha = 1; c.clearRect(0, 0, f.img.width, f.img.height);
      if (tutta) c.drawImage(f.fondo, 0, 0);
      var scorre = Math.floor(T * 7);
      // dentro: il codice, fioco (i simboli si stampano gia' scritti, in pixel veri del foglio)
      var fs1 = Math.round(CEL * 1.15 * pr * 2) / 2;
      for (i = 0; i < S.celle.length; i++) {
        e = S.celle[i];
        quota = (e.y - S.Y0) / S.LH; soglia = forma * 1.3 - e.h * 0.3;   // il codice si raccoglie dall'alto
        if (quota > soglia || e.h2 < sfalda) continue;
        var X = (e.x - S.X0) * pr, Y = (e.y - S.Y0) * pr;
        if (!tutta) { c.globalAlpha = 0.9; c.fillStyle = '#000'; c.fillRect(X - CEL * 0.55 * pr, Y - CEL * 0.55 * pr, CEL * 1.1 * pr, CEL * 1.1 * pr); }
        nuova = forma < 1 && soglia - quota < 0.08;
        ch = glifo(f.seme * 3.7 + i * 1.91 + (e.h < 0.35 ? Math.floor(T * (3 + e.h * 9)) : 0) + (e.r - scorre) * 0.013);
        c.globalAlpha = nuova ? 1 : 0.26 + 0.22 * (0.5 + 0.5 * Math.sin(T * 2.6 + e.h * 40));
        sp = francobollo(ch, nuova ? BIANCO : (e.h > 0.93 ? ROSSO : VERDE[(e.h * 2) | 0]), fs1, 1);
        c.drawImage(sp.c, X - sp.w / 2, Y - sp.h / 2);
      }
      // il contorno: fitto, acceso. A sinistra verde chiaro, a destra il riflesso rosso dello schermo
      var fs2 = Math.round(CEL2 * 1.4 * pr * 2) / 2;
      for (i = 0; i < S.orlo.length; i++) {
        e = S.orlo[i];
        quota = (e.y - S.Y0) / S.LH; soglia = forma * 1.3 - e.h * 0.3;
        if (quota > soglia || e.h2 < sfalda) continue;
        nuova = forma < 1 && soglia - quota < 0.08;
        ch = glifo(f.seme * 5.3 + i * 2.37 + (e.h < 0.3 ? Math.floor(T * (4 + e.h * 10)) : 0));
        c.globalAlpha = (nuova ? 1 : 0.7 + 0.3 * Math.sin(T * 4 + e.h * 20)) * e.c;
        sp = francobollo(ch, nuova ? BIANCO : e.destra ? (e.h < 0.8 ? ROSSO : VERDE[3]) : (e.h < 0.12 ? BIANCO : VERDE[2 + (e.h > 0.6 ? 1 : 0)]), fs2, 1);
        c.drawImage(sp.c, (e.x - S.X0) * pr - sp.w / 2, (e.y - S.Y0) * pr - sp.h / 2);
      }
      c.globalAlpha = 1;
      f.imgT = T;
    }

    function nasci() {
      var o = occhioDi(); if (!o || scr.classList.contains('grande')) return;
      var p = dove(scr); if (!p) return;
      // sparsi su tutta l'iride, senza ammucchiarsi: un passo d'oro, e un po' di caso
      var u = ((nati * 0.618034 + 0.13) % 1) * 2 - 1; u = Math.max(-1, Math.min(1, u + (Math.random() - 0.5) * 0.16)); nati++;
      var rd = radice(o, p, u); if (rd.chiuso) return;
      var bordo = p.y + scr.offsetHeight;                     // il bordo di sotto del monitor
      var fs = Math.round((tel ? 6.5 + Math.random() * 2.5 : 7 + Math.random() * 3.2) * 2) / 2;   // a mezzi pixel: meno francobolli
      var sc = tel ? 1 + Math.floor(Math.random() * 3) * 0.2 : 1.5 + Math.floor(Math.random() * 4) * 0.25;   // a scalini: meno francobolli
      var bx = rd.x + u * scr.offsetWidth * (0.06 + Math.random() * 0.08) + (Math.random() - 0.5) * 10;
      var fine = bordo + (H - bordo) * (0.4 + Math.random() * 0.57);
      fine = Math.min(fine, H - 140 * sc - 30);
      if (fine < bordo + 40) fine = bordo + 40;
      // il ventaglio: piu' il filo nasce di lato, piu' va di lato; ma resta nella pagina
      var slope = u * 0.3 + (Math.random() - 0.5) * 0.2, giu = fine - bordo;
      var xf = bx + giu * slope, xo = Math.max(30, Math.min(W - 30, xf));
      if (xo !== xf) slope = (xo - bx) / giu;
      fili.push({
        u: u, rx: rd.x, ry: rd.y, bx: bx, bordo: bordo, fine: fine, slope: slope,
        amp: 2 + Math.random() * 7, freq: 0.004 + Math.random() * 0.008, ph: Math.random() * 6.28,
        y: rd.y, v: 0, sosta: 0, t: 0, fs: fs, passo: fs * 1.08, vel: 5 + Math.random() * 7,
        vp: 160 + Math.random() * 220, seme: Math.random() * 1000, fase: 0, secca: 0, sc: sc, img: null, imgT: -1
      });
    }
    // dove sta il filo, in orizzontale, all'altezza y: sull'occhio scivola dalla radice al bordo del
    // monitor, poi giu' a ventaglio con una piccola onda
    function xDi(f, y) {
      if (y <= f.bordo) {
        var k = cl((y - f.ry) / Math.max(1, f.bordo - f.ry));
        return f.rx + (f.bx - f.rx) * k * k * (3 - 2 * k);
      }
      var d = y - f.bordo;
      return f.bx + d * f.slope + Math.sin(d * f.freq + f.ph) * f.amp * Math.min(1, d / 140);
    }
    function muovi(f, dt) {
      if (f.y < f.bordo) {                                   // sull'occhio: scende piano
        f.v += (42 - f.v) * dt * 2.5;
        f.y += f.v * dt;
        return;
      }
      // giu' per il sito, a scatti: si ferma, riparte, rallenta finendo
      var resto = Math.max(0.15, 1 - (f.y - f.bordo) / Math.max(1, f.fine - f.bordo));
      if (f.sosta > 0) { f.sosta -= dt; f.v *= 0.8; }
      else {
        f.v += ((55 + 120 * resto) * (0.75 + 0.25 * Math.sin(f.t * 1.7 + f.ph)) - f.v) * dt * 3;
        if (Math.random() < dt * 0.35) f.sosta = 0.15 + Math.random() * 0.7;
      }
      f.y += f.v * dt;
      if (f.y >= f.fine) { f.y = f.fine; f.fase = 1; f.secca = 0; }   // il filo e' finito: il codice si raccoglie in una sagoma
    }

    // IL FILO: una colonna di simboli lungo la sua strada, e dietro un capello di luce
    function disegnaFilo(f, al, vuota) {
      var yTop = f.ry + 1 + (f.y - f.ry) * vuota;           // il filo si svuota dall'alto
      var a = Math.max(yTop, vY0 - 20), b = Math.min(f.y, vY1 + 20);
      if (b <= a) return;
      var passo = f.passo, k, yy;
      // il capello: sottilissimo, appena visibile, tiene insieme i simboli
      x.globalAlpha = al * 0.22; x.strokeStyle = '#5fe07a'; x.lineWidth = 0.6;
      x.beginPath(); x.moveTo(xDi(f, a), a);
      for (yy = a + passo * 2; yy < b; yy += passo * 2) x.lineTo(xDi(f, yy), yy);
      x.lineTo(xDi(f, b), b); x.stroke();
      // i simboli: fissi lungo il filo, ma il codice dentro scorre in giu'
      var flusso = Math.floor(T * f.vel);
      var k0 = Math.ceil((a - f.bordo) / passo), k1 = Math.floor((b - f.bordo) / passo);
      var lung = (f.y - f.ry) / passo, kp = (T * f.vp / passo + f.seme) % (lung + 40) - 20;   // un pacchetto che corre giu'
      var kt = (f.y - f.bordo) / passo;
      for (k = k0; k <= k1; k++) {
        yy = f.bordo + k * passo;
        var dT = kt - k, n = k - flusso, h = caso(f.seme + n * 1.37);
        var ch = glifo(f.seme * 1.3 + n * 2.71 + (h < 0.15 ? Math.floor(T * 9) : 0));
        var kk = k - (f.ry - f.bordo) / passo;                  // quanti simboli dalla radice
        var col, a1;
        if (f.fase === 0 && dT < 1) { col = BIANCO; a1 = 1; }                       // la punta che scende
        else if (f.fase === 0 && dT < 8) { col = VERDE[3]; a1 = 1 - dT / 8 * 0.4; }   // la scia fresca
        else if (Math.abs(kk - kp) < 2.2) { col = BIANCO; a1 = 0.85; }               // il pacchetto
        else {
          col = h < 0.1 ? ROSSO : VERDE[(h * 4) | 0];
          a1 = 0.42 + 0.3 * (0.5 + 0.5 * Math.sin(T * 3.3 + k * 0.9 + f.ph));
        }
        if (kk < 2) a1 *= 0.4 + 0.3 * kk;                       // attaccato all'iride: nasce piano
        x.globalAlpha = al * a1;
        segno(ch, col, f.fs, xDi(f, yy), yy);
      }
    }
    // LA SAGOMA IMPICCATA in fondo al filo: il codice ci si raccoglie, cala con uno strattone, dondola
    function impiccata(f, al, sfalda) {
      var S = sagoma(), s = f.sc, t = f.secca;
      var forma = cl(t / 1.5);
      var tira = 1 - Math.pow(1 - cl(t / 0.9), 3);
      var rimb = t > 0.9 ? Math.sin((t - 0.9) * 10) * Math.exp(-(t - 0.9) * 2.4) * 4 * s : 0;   // la corda si tende e rimbalza
      var corda = (10 + 12 * s) * tira + rimb;
      var ang = Math.sin(T * 1.1 + f.ph) * 0.06 + Math.sin(T * 0.37 + f.ph * 2) * 0.03 + Math.sin(t * 2.4) * Math.exp(-t * 0.5) * 0.16;
      var giro = 0.8 + 0.2 * Math.cos(T * 0.45 + f.ph);   // gira piano su se stessa: di profilo e' piu' stretta
      if (forma < 1 || sfalda > 0 || T - f.imgT > 0.35) scriviSagoma(f, forma, sfalda);
      x.save();
      x.translate(f.x, f.y); x.rotate(ang);
      // la corda: il filo che continua, ancora di codice
      var passo = f.passo, nc = Math.floor(corda / passo), flusso = Math.floor(T * f.vel);
      for (var k = 1; k <= nc; k++) {
        if (caso(f.seme + k * 5.1) < sfalda) continue;
        var n = k - flusso;
        x.globalAlpha = al * (0.5 + 0.25 * Math.sin(T * 3 + k));
        segno(glifo(f.seme + n * 2.71), VERDE[(caso(f.seme + n) * 4) | 0], f.fs, 0, k * passo);
      }
      x.translate(0, corda);
      x.scale(giro, 1);
      x.globalAlpha = al;
      x.drawImage(f.img, S.X0 * s, S.Y0 * s, S.LW * s, S.LH * s);
      x.restore();
      x.globalAlpha = 1;
    }

    var prima = 0, prossima = 0;
    function giro(ora) {
      if (!document.body.contains(sez)) return;
      requestAnimationFrame(giro);
      if (prima && ora - prima < 30) return;                 // trenta volte al secondo bastano al codice che cola
      var dt = Math.min(0.07, (ora - (prima || ora)) / 1000); prima = ora;
      if (document.hidden) return;
      var vis = sez.getBoundingClientRect(); if (vis.bottom < 0 || vis.top > innerHeight) return;   // fuori vista: si ferma
      misura();
      if (!W || !H) return;
      vY0 = -vis.top; vY1 = vY0 + innerHeight; T = ora / 1000;
      // nuovi fili, spesso: all'inizio un fiotto, poi uno ogni poco
      if (ora > prossima) {
        var vive = 0; for (var n = 0; n < fili.length; n++) if (fili[n].fase === 0) vive++;
        prossima = ora + (nati < 6 ? 140 + Math.random() * 160 : 380 + Math.random() * 700);
        if (vive < MAXV && fili.length < MAXT) nasci();
      }
      // le radici seguono l'iride: il filo resta attaccato all'occhio mentre guarda in giro
      var o = occhioDi(), p = o && !scr.classList.contains('grande') ? dove(scr) : null;
      var x0 = 1e9, x1 = -1e9, y1 = 0, i, f;
      for (i = fili.length - 1; i >= 0; i--) {
        f = fili[i];
        f.t += dt;
        if (p) { var rd = radice(o, p, f.u); if (!rd.chiuso) { f.rx = rd.x; f.ry = Math.min(rd.y, f.bordo - 4); } }
        if (f.fase === 0) muovi(f, dt);
        else { f.secca += dt; if (f.secca > DURA) { fili.splice(i, 1); continue; } }
        f.x = xDi(f, f.y);
        var lo = Math.min(f.rx, f.bx, f.x), hi = Math.max(f.rx, f.bx, f.x);
        if (f.y > f.bordo) { var xm = xDi(f, (f.bordo + f.y) / 2); lo = Math.min(lo, xm); hi = Math.max(hi, xm); }
        var mg = f.amp + f.fs + 4, fondo = f.y + f.fs;
        if (f.fase === 1) { mg = Math.max(mg, 40 * f.sc); fondo = f.y + 30 * f.sc + 116 * f.sc; }
        if (lo - mg < x0) x0 = lo - mg; if (hi + mg > x1) x1 = hi + mg; if (fondo > y1) y1 = fondo;
      }
      // si pulisce solo la striscia sporca (quella di prima e quella di adesso)
      // e solo nella fascia che si vede (piu' un margine che contiene una sagoma intera): fuori non si disegna
      var m = 12, b0 = Math.max(0, vY0 - 420), b1 = Math.min(y1 + m, vY1 + 420);
      var nuovo = x1 >= x0 && b1 > b0 ? [x0 - m, b0, x1 - x0 + m * 2, b1 - b0] : null;
      if (sporco) x.clearRect(sporco[0], sporco[1], sporco[2], sporco[3]);
      if (nuovo) x.clearRect(nuovo[0], nuovo[1], nuovo[2], nuovo[3]);
      sporco = nuovo;
      x.textAlign = 'center'; x.textBaseline = 'middle';
      for (i = 0; i < fili.length; i++) {
        f = fili[i];
        var vuota = f.fase === 1 ? cl((f.secca - DURA * 0.45) / (DURA * 0.3)) : 0;   // il filo si svuota dall'alto, nella sagoma
        var sfalda = f.fase === 1 ? cl((f.secca - DURA * 0.76) / (DURA * 0.24)) : 0;  // poi la sagoma si sfalda
        disegnaFilo(f, 1, vuota);
        if (f.fase === 1 && f.y < vY1 + 20 && f.y > vY0 - 400) impiccata(f, 1, sfalda);
      }
      x.globalAlpha = 1;
    }
    misura();
    prossima = performance.now() + 400;
    requestAnimationFrame(giro);
  }

  function schermo(el, dopo) {
    if (!el) return null;
    if (!document.getElementById('lm-css-schermo')) {
      var st = document.createElement('style'); st.id = 'lm-css-schermo';
      st.textContent =
        '#liminal .lm-schermo{position:relative;width:min(520px,88vw);aspect-ratio:16/9;margin:6px auto 4px;background:#000;overflow:hidden;cursor:pointer;' +
          'border:2px solid #24201d;border-radius:6px;box-shadow:0 0 0 1px rgba(255,70,140,.35),0 0 38px rgba(196,33,28,.28),inset 0 0 40px rgba(0,0,0,.9);-webkit-tap-highlight-color:transparent;outline:none;touch-action:manipulation}' +
        '#liminal .lm-schermo:focus-visible{box-shadow:0 0 0 2px #c4211c}' +
        '#liminal .lm-schermo .lm-occhio-box{position:absolute;inset:0}' +
        /* premuto: lo schermo si allarga fino a riempire tutto, e dentro va lo spot */
        '#liminal .lm-schermo.grande{position:fixed;z-index:2147483000;margin:0;border-radius:0;border-color:#000;transition:left .55s cubic-bezier(.7,0,.2,1),top .55s cubic-bezier(.7,0,.2,1),width .55s cubic-bezier(.7,0,.2,1),height .55s cubic-bezier(.7,0,.2,1)}' +
        '#liminal .lm-schermo.grande video{object-fit:contain}' +
        '#liminal .lm-schermo .lm-chiudi{position:absolute;top:calc(12px + env(safe-area-inset-top,0px));right:14px;z-index:3;display:none;font:11px Consolas,monospace;letter-spacing:.2em;text-transform:uppercase;color:#fff;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.3);padding:8px 12px;pointer-events:none}' +
        '#liminal .lm-schermo.grande.va .lm-chiudi{display:block}' +
        '#liminal .lm-posto{display:block;width:min(520px,88vw);aspect-ratio:16/9;margin:6px auto 4px}' +
        '#liminal .lm-schermo video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000;opacity:0;pointer-events:none}' +
        '#liminal .lm-schermo video.si{opacity:1}' +
        '#liminal .lm-schermo .lm-spot{position:absolute;left:0;right:0;bottom:7%;text-align:center;font:11px Consolas,monospace;letter-spacing:.26em;text-transform:uppercase;color:#ff3b2b;text-shadow:0 0 6px rgba(255,30,15,.8);animation:lmCursore 1.4s steps(1) infinite;pointer-events:none}' +
        '#liminal .lm-schermo.va .lm-spot{display:none}' +
        '#liminal .lm-schermo::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.18) 0 1px,transparent 1px 3px)}' +
        '#liminal section.entra .logo.grande{display:none}' +
        '@media (max-height:700px){#liminal .lm-schermo,#liminal .lm-posto{width:min(420px,80vw)}}' +
        /* in cima l'occhio, sotto le porte. Sul computer la prima schermata e' SOLO l'occhio, grande;
           un clic altrove fa scendere alle porte (la scritta in basso lo dice) */
        '#liminal .lm-cima,#liminal .lm-porte{position:relative;width:100%;display:flex;flex-direction:column;align-items:center;gap:22px}' +
        '#liminal .lm-porte{z-index:2}' +
        '#liminal section.entra .stato{z-index:2}' +
        '#liminal .lm-giu{display:none;z-index:2;pointer-events:none}' +
        '@media (min-width:901px){' +
          '#liminal section.entra{padding:0;gap:0;justify-content:flex-start}' +
          '#liminal .lm-cima{height:100vh;height:100svh;justify-content:center;flex:none;gap:0}' +
          '#liminal .lm-cima .lm-schermo,#liminal .lm-cima .lm-posto{width:min(1080px,84vw,calc((100vh - 170px) * 1.7778));margin:0 auto}' +
          '#liminal .lm-porte{min-height:100vh;min-height:100svh;justify-content:center;padding:48px 22px;box-sizing:border-box;flex:none}' +
          '#liminal .lm-giu{display:block}' +
        '}' +
        /* l'inchiostro che l'occhio piange: sopra lo schermo, sotto le scritte e le porte (che si leggono) */
        '#liminal canvas.lm-inchiostro{position:absolute;left:0;top:0;z-index:1;pointer-events:none}' +
        '#liminal .lm-schermo:not(.grande){z-index:0}' +   /* l'occhio (z 3) resta dentro lo schermo: l'inchiostro gli passa sopra */
        '@media (min-width:901px){#liminal section.entra>.viso{bottom:auto;height:100vh;height:100svh}}';
      document.head.appendChild(st);
    }
    var box = el.querySelector('.lm-occhio-box'), v = el.querySelector('video'), occhio = null, va = false;
    var chiudi = document.createElement('span'); chiudi.className = 'lm-chiudi'; chiudi.textContent = 'tocca per chiudere \u2715'; el.appendChild(chiudi);
    var posto = null;   // il buco che resta nella pagina mentre lo schermo e' grande
    function allarga() {
      var r = el.getBoundingClientRect();
      posto = document.createElement('div'); posto.className = 'lm-posto';
      el.parentNode.insertBefore(posto, el);
      el.style.left = r.left + 'px'; el.style.top = r.top + 'px'; el.style.width = r.width + 'px'; el.style.height = r.height + 'px';
      el.classList.add('grande');
      L.appendChild(el);   // fuori dalla pagina che scorre: copre tutto
      void el.offsetWidth;
      el.style.left = '0px'; el.style.top = '0px'; el.style.width = innerWidth + 'px'; el.style.height = innerHeight + 'px';
    }
    function rimpicciolisci() {
      if (!posto) return;
      var r = posto.getBoundingClientRect();
      el.style.left = r.left + 'px'; el.style.top = r.top + 'px'; el.style.width = r.width + 'px'; el.style.height = r.height + 'px';
      var p = posto; posto = null;
      setTimeout(function () {
        el.classList.remove('grande'); el.removeAttribute('style');
        if (p.parentNode) { p.parentNode.insertBefore(el, p); p.remove(); }
      }, 560);
    }
    addEventListener('resize', function () { if (posto) { el.style.width = innerWidth + 'px'; el.style.height = innerHeight + 'px'; } });
    v.src = BASE + 'liminal/presentazione.mp4?v=1';
    function monta() { if (!window.LiminalBocca || !LiminalBocca.mini) return; box.innerHTML = ''; occhio = LiminalBocca.mini(box); }
    monta();
    function ferma() {
      va = false; el.classList.remove('va');
      try { v.pause(); } catch (e) { /* niente */ }
      // finito o saltato: dietro lo spot, che copre ancora tutto, la pagina scende alle porte;
      // poi lo schermo torna al suo posto (lassu') e sotto ci sono le porte da cliccare
      if (dopo) dopo();
      rimpicciolisci();
      v.style.clipPath = ''; v.style.webkitClipPath = ''; v.classList.remove('si');
      monta();
    }
    function premi() {
      if (va) { ferma(); return; }
      va = true; el.classList.add('va');
      allarga();
      // si parte SUBITO, dentro il tocco: e' l'unico modo perche' il telefono lasci suonare.
      // Il video c'e' gia', nascosto dietro l'occhio: la pupilla lo scopre
      try {
        v.currentTime = 0; v.muted = false;
        var pr = v.play();
        if (pr && pr.catch) pr.catch(function () { v.muted = true; v.play().catch(function () { }); });
      } catch (e) { /* niente */ }
      if (!occhio) { v.classList.add('si'); return; }
      occhio.apri({
        iride: function () { v.classList.add('si'); return v; },
        fine: function () { occhio = null; }
      });
    }
    v.addEventListener('ended', ferma);
    el.addEventListener('click', function (e) { e.stopPropagation(); premi(); });
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); premi(); } });
    // se si esce (sito classico o desktop), lo spot si ferma
    document.addEventListener('visibilitychange', function () { if (document.hidden && va) ferma(); });
    return { occhio: function () { return va ? null : occhio; } };
  }

})();
