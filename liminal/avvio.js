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
    '#liminal.lm-dipinto::before{opacity:.15}#liminal::before{content:"";position:absolute;inset:0;z-index:50;transition:opacity .8s;pointer-events:none;background:repeating-linear-gradient(to bottom,rgba(0,0,0,0.17) 0 1px,transparent 1px 3px),radial-gradient(ellipse at center,transparent 55%,rgba(0,0,0,0.28) 100%)}' +
    '#liminal .grana{position:absolute;inset:-50%;z-index:49;pointer-events:none;opacity:.09;background-image:url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'160\' height=\'160\'><filter id=\'n\'><feTurbulence type=\'fractalNoise\' baseFrequency=\'.9\' numOctaves=\'2\' stitchTiles=\'stitch\'/></filter><rect width=\'100%\' height=\'100%\' filter=\'url(%23n)\'/></svg>");animation:lmGrana .5s steps(4) infinite}' +
    '@keyframes lmGrana{0%{transform:translate(0,0)}25%{transform:translate(-7%,4%)}50%{transform:translate(5%,-6%)}75%{transform:translate(-3%,7%)}}' +
    '#liminal.scatto{animation:lmScatto .16s steps(2) 1;text-shadow:3px 0 rgba(255,0,40,.7),-3px 0 rgba(200,190,184,.6)}' +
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
    /* il corridoio di codice (liminal/corridoio.js), dietro a tutto */
    '#liminal .lm-corr{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}#liminal.corr-ferma{background:#030303 center/cover no-repeat}' +
    '#liminal .marca{position:absolute;left:0;right:0;top:auto;bottom:calc(50% + clamp(40px,8vh,96px));z-index:4;pointer-events:none;font:200 min(13vw,19vh)/1 "Segoe UI",system-ui,sans-serif;letter-spacing:-.045em;color:#fff4e4;text-shadow:.014em 0 rgba(255,24,40,.75),-.014em 0 rgba(120,255,140,.4),0 0 .5em rgba(255,40,24,.5);animation:lmMarca 6.5s infinite;transition:opacity .4s}' +
    '#liminal .marca i{font-style:normal;color:#ff3b2b}' +
    '@keyframes lmMarca{0%,91%,95%,100%{transform:none;clip-path:none;opacity:1}92%{transform:translateX(-.05em) skewX(-9deg);clip-path:inset(0 0 48% 0)}93%{transform:translateX(.06em);clip-path:inset(38% 0 12% 0)}94%{transform:none;clip-path:none;opacity:.35}}' +
    '#liminal .fase .nome{font-size:clamp(34px,6vw,74px);font-weight:200;letter-spacing:-.02em}#liminal .fase .log{font-size:14px;color:#c8beb2;text-shadow:0 0 6px #000}#liminal .fase .log b{color:#ff4a3a}#liminal .fase .piccolo{opacity:.75}' +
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
    '@media (prefers-reduced-motion:reduce){#liminal .grana,#liminal .sfondo,#liminal .marca{animation:none}#liminal .pres-salta{animation:none;opacity:.58}}';

  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  // tornando indietro col browser la pagina si riprende dalla cache: niente schermo nero
  addEventListener('pageshow', function (e) { if (e.persisted && L) L.style.opacity = '1'; });
  var L = document.createElement('div'); L.id = 'liminal'; L.setAttribute('role', 'dialog'); L.setAttribute('aria-label', 'liminal.exe');
  document.body.insertBefore(L, document.body.firstChild);

  var RUOTA = '<div class="ruota">' + [0, 1, 2, 3, 4].map(function (i) { return '<i style="animation-delay:' + (i * 0.12) + 's"></i>'; }).join('') + '</div>';
  var GRANA = '<div class="grana" aria-hidden="true"></div>';
  var CORR = null;   // il corridoio: uno solo, passa da una schermata all'altra
  function corridoio(dove, luce) {
    CORR = window.LiminalCorridoio ? window.LiminalCorridoio.monta(dove) : null; if (CORR) { CORR.guida(null); CORR.luce(luce); }
    // subito la foto ferma (20 KB): il corridoio vero ci sfuma sopra appena e' pronto. Senza WebGL2 resta lei
    { L.classList.add('corr-ferma'); L.style.backgroundImage = 'linear-gradient(rgba(3,3,3,.4),rgba(3,3,3,.4)),url("' + BASE + 'liminal/corridoio-' + (innerHeight > innerWidth ? 'alto' : 'largo') + '.webp?v=5")'; }
  }
  function fase(html) { L.innerHTML = GRANA + '<div class="fase">' + html + '</div>'; return L.lastChild; }

  /* gli scatti: ogni tanto lo schermo perde il segnale per un attimo.
     Più il programma è guasto (C, da 0 a 1, cresce scendendo nella
     scelta) più gli scatti sono spessi e lunghi. */
  var C = 0, calmo = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function bersaglio() { return L.querySelector('.pagina') || L; }
  // lo scatto prende solo cio' che si vede: in cima il corridoio. Sulla pagina intera, lunghissima, il ritaglio la farebbe sparire
  function scosso() { var c = CORR && CORR.el.closest('section.entra'); return c && L.scrollTop < c.offsetHeight - L.clientHeight * 0.3 ? CORR.el.parentNode : bersaglio(); }
  function scatto() {
    if (!document.body.contains(L)) return;
    if (!calmo && Math.random() < 0.45 + C * 0.5) {
      var b = scosso(); b.classList.add('scatto');
      setTimeout(function () { b.classList.remove('scatto'); }, 170 + C * 260);
    }
    setTimeout(scatto, 2300 * (1 - C * 0.82));
  }
  scatto();

  /* ============================================================
     3 · la scelta — e sotto, il programma che si guasta.
     In cima le quattro porte, subito usabili. Chi scende entra
     subito nella storia in loop, e in fondo, dopo qualche giro, la diagnostica, il
     corridoio che si allunga («Chiudi gli occhi, ED.») e il crollo.
     Più si scende più liminal.exe si rompe (C va da 0 a 1): righe
     strappate, finestre d'errore che si moltiplicano, il cursore che
     lascia la scia, il titolo della scheda che «non risponde».
     Risalendo torna tutto a posto. Le porte vere funzionano sempre.
     ============================================================ */
  /* LA PAGINA DELLE SCELTE sta in liminal/viaggio.js: l'occhio, la descrizione, il corridoio coi quattro siti. Per chi ha fretta c'e' la sfera
     rossa del menu (menu-rosso.js), in alto a destra: finche' si sceglie si vede sempre */
  var CSS_PORTE = '' +
    /* e il bottoncino dello schermo intero (schermo-intero.js) qui non serve: lo apre gia' qualunque tocco, e copriva il nome */
    'body:has(#liminal.scorre) #eb-fs{display:none!important}' +
    '';   // tutto il resto della pagina delle scelte sta in liminal/viaggio.js
  var CSS2 = '' +
    '#liminal.scorre{display:block;overflow-x:hidden;overflow-y:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;text-align:center}' +
    '#liminal.scorre::-webkit-scrollbar{display:none}' +
    '#liminal.scorre::before,#liminal.scorre .grana{position:fixed}' +
    '#liminal .pagina{position:relative;z-index:2;--c:0;text-shadow:calc(var(--c)*3.5px) 0 rgba(255,0,40,.55),calc(var(--c)*-3.5px) 0 rgba(200,190,184,.45)}' +
    '#liminal .lm-palco.scatto{animation:lmScatto .16s steps(2) 1}#liminal .pagina.scatto{animation:lmScattoP .16s steps(2) 1}@keyframes lmScattoP{0%{transform:translate(-6px,0)}50%{transform:translate(5px,1px)}100%{transform:none}}' +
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
    '#liminal .giu{position:absolute;bottom:22px;left:0;right:0;font:14px Consolas,monospace;letter-spacing:.16em;text-transform:uppercase;color:#f1e8dc;text-shadow:0 0 8px #000,0 0 3px #000;animation:lmGiu 2.4s ease-in-out infinite}' +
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
    /* la storia fatta di caratteri (05-09, liminal/storia.js): sezioni lunghe e vuote, solo immagine */
    '#liminal section.st{display:block;height:340vh;min-height:0;padding:0;gap:0}#liminal section.st.tr{height:230vh}#liminal section.st[data-n="10"]{height:620vh}#liminal section.st.nuova{height:240vh}' +
    /* il crollo */
    '#liminal section.diag{display:block;height:220vh;min-height:0;padding:0}' +
    // la storia comincia sotto la coda dei quattro siti, che sfuma
    '#liminal section.siti+section.st{margin-top:-26vh}' +
    '#liminal .diag-in{position:sticky;top:0;height:100vh;height:100svh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:48px 22px;box-sizing:border-box}' +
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
    '#liminal .viso{position:absolute;inset:0;z-index:-1;background:center 30%/min(90vh,90vw) no-repeat;filter:grayscale(1) contrast(1.6) brightness(.5) blur(2px);opacity:.07;mix-blend-mode:screen;animation:lmViso 11s ease-in-out infinite;pointer-events:none}' +
    '@keyframes lmViso{0%,100%{opacity:.05;transform:scale(1)}50%{opacity:.11;transform:scale(1.04)}86%{opacity:.06;transform:scale(1.02) translateX(0)}87%{opacity:.22;transform:scale(1.02) translateX(-12px);filter:grayscale(1) invert(1) contrast(2.4) brightness(.6)}88%{opacity:.06;transform:scale(1.02)}}' +
    '#liminal .stato{position:absolute;top:0;left:0;right:0;display:flex;justify-content:space-between;gap:12px;padding:14px 22px;font:10px Consolas,monospace;letter-spacing:.22em;text-transform:uppercase;color:#5b6370}' +
    '#liminal .stato b{font-weight:400;color:#c4211c}' +
    '#liminal .crollo{position:fixed;inset:0;z-index:60;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;overflow:hidden;text-align:center;padding:24px}' +
    '#liminal .crollo .faccia{position:absolute;inset:0;background:center/cover no-repeat;filter:grayscale(1) contrast(2.6) brightness(.7);opacity:0;mix-blend-mode:screen}' +
    '#liminal .crollo .faccia.on{opacity:.55;filter:grayscale(1) invert(1) contrast(3)}' +
    '#liminal .crollo b{position:relative;font:700 clamp(20px,4vw,40px) Consolas,monospace;color:#ff3b2b;letter-spacing:.06em;text-shadow:4px 0 rgba(255,0,40,.8),-4px 0 rgba(200,190,184,.7)}' +
    '#liminal .crollo-frase{position:relative;font:300 clamp(16px,2.4vw,24px) "Segoe UI",system-ui,sans-serif;color:#f1ece4;letter-spacing:.04em}' +
    '#liminal .crollo pre{position:relative;margin:0;font:11px/1.4 Consolas,monospace;color:#7d8590;text-align:left;max-width:92vw;overflow:hidden;white-space:pre-wrap;word-break:break-all;max-height:40vh}' +
    '#liminal .lm-risali{position:fixed;right:14px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:44;display:flex;align-items:center;justify-content:center;width:42px;height:42px;padding:0;color:#f1ece4;background:rgba(8,3,3,.6);border:1px solid rgba(255,232,210,.5);border-radius:50%;cursor:pointer;opacity:0;transform:translateY(12px);pointer-events:none;transition:opacity .35s,transform .35s,filter .2s;filter:drop-shadow(0 0 6px rgba(0,0,0,.9))}' +
    '#liminal .lm-risali.on{opacity:1;transform:none;pointer-events:auto}' +
    '#liminal .lm-risali:hover,#liminal .lm-risali:focus-visible{outline:none;transform:translateY(-4px);filter:drop-shadow(0 0 10px rgba(196,33,28,.8))}' +
    '#liminal .lm-risali svg{width:28px;height:28px;display:block}' +
    '#liminal .avviso{position:fixed;left:50%;bottom:26px;z-index:42;transform:translateX(-50%);font:11px Consolas,monospace;letter-spacing:.24em;text-transform:uppercase;color:#cfcac2;background:rgba(0,0,0,.7);border:1px solid rgba(255,255,255,.15);padding:9px 16px;animation:lmIn .4s;white-space:nowrap}' +
    '#liminal.lm-fuori .pops,#liminal.lm-fuori canvas.rumore,#liminal.lm-fuori canvas.scie,#liminal.lm-fuori .avviso{opacity:0!important;pointer-events:none!important;transition:opacity .25s}' +
    '@media (max-width:600px){#liminal .stato span:last-child{display:none}#liminal .term{font-size:11.5px;padding:14px}#liminal section{padding:40px 16px}#liminal section.st{height:270vh;padding:0}#liminal section.diag{padding:0}#liminal .diag-in{padding:40px 16px}#liminal section.st.tr{height:190vh}}';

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
  /* #porte nell'indirizzo: si riapre liminal gia' sulle porte. «torna all'hub» invece torna all'occhio, in cima */
  var versoPorte = /[#&]porte\b/.test(location.hash);
  var DENTRO = { classico: 'sito.html', desktop: 'desktop/index.html?acceso' };
  function apriDentro(chi, storia, pronto) {
    if (dentro || !DENTRO[chi]) { if (pronto) pronto(); return; }
    Array.prototype.forEach.call(L.querySelectorAll('.lm-schermo.va'), function (el) { (el.lmFerma || el.click).call(el); });   // lo spot si ferma, senza cerimonie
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
    // pronto: davanti ci sono gia' i caratteri che girano (scomponi.js), niente sfumature
    if (pronto) { box.style.transition = 'none'; box.style.opacity = '1'; L.style.transition = 'none'; } else L.style.transition = 'opacity .38s';
    L.style.opacity = '0';
    function primo() {
      fr.removeEventListener('load', primo);
      if (pronto) { if (pronto.fatto) return; pronto.fatto = true; }
      box.style.transition = 'opacity .45s'; box.style.opacity = '1'; if (pronto) setTimeout(pronto, 120);
      // sotto, liminal si spegne del tutto (niente animazioni che girano a vuoto)
      setTimeout(function () { if (dentro && dentro.box === box && L.parentNode) L.parentNode.removeChild(L); }, 480);
    }
    fr.addEventListener('load', primo);
    // coi caratteri davanti non si aspetta l'ultima immagine o un servizio esterno lento: basta che la pagina ci sia
    if (pronto) (function guarda(n) {
      if (!dentro || dentro.box !== box || pronto.fatto) return; var c = false;
      try { c = fr.contentWindow.location.href !== 'about:blank' && fr.contentDocument.readyState !== 'loading'; } catch (e) { /* niente */ }
      if (c || n > 150) setTimeout(primo, 900); else setTimeout(guarda, 100, n + 1);
    })(0);
    fr.addEventListener('load', function () { try { document.title = fr.contentDocument.title || TITOLO; fr.contentWindow.focus(); } catch (e) { /* niente */ } });
  }
  function chiudiDentro() {
    if (!dentro) return;
    var d = dentro; dentro = null;
    if (window.Scomponi) Scomponi.basta();   // indietro a meta' dell'apertura
    try { if (d.fr.contentWindow.Passaggio) d.fr.contentWindow.Passaggio.sfuma(480); } catch (e) { /* niente */ }   // i suoni del sito che si chiude; la musica di liminal continua
    function scambia() {
      if (!L.parentNode) document.body.insertBefore(L, document.body.firstChild);
      L.style.opacity = '1'; document.title = TITOLO;
      versoPorte = false;   // si torna all'occhio, in cima alla pagina
      scegli(); scatto();
      try { L.scrollTop = 0; } catch (e) { /* niente */ }
      try { d.fr.src = 'about:blank'; } catch (e) { /* niente */ } d.box.remove();
    }
    if (window.Passaggio) Passaggio.batti(scambia, true); else scambia();
  }
  addEventListener('popstate', function (e) {
    var chi = e.state && e.state.lmDentro;
    if (dentro && !chi) chiudiDentro();
    else if (!dentro && chi) apriDentro(chi);   // «avanti»: si riapre
  });
  window.LiminalDentro = { apri: function (chi) {
    if (dentro || !DENTRO[chi]) return;
    var foto = BASE + 'liminal/siti/' + chi + '.webp?v=1';
    if (!L.parentNode || !window.Scomponi || !Scomponi.passa({ da: foto, a: foto, copri: function (pronto) { apriDentro(chi, 'nuova', pronto); } })) apriDentro(chi, 'nuova');
  }, chiudi: function () { if (dentro) history.back(); } };

  /* 1 · l'accensione (chi l'ha già vista in questa visita va dritto alla scelta) */
  var apri = (q.match(/[?&]apri=(classico|desktop)\b/) || [])[1];
  if (giaAcceso) { scegli(); if (apri) apriDentro(apri, 'sostituisci'); consenso(); return; }
  if (apri) { try { history.replaceState(null, '', location.pathname); } catch (e) { /* niente */ } }
  /* si apre come un computer: subito la foto, EB, «Accedi». L'accensione con le scritte resta per chi preme «riavvia» (?riavvio) */
  if (!forza) { accesso(); consenso(); return; }
  var righe = [
    'liminal bios 0.9 · memoria ok',
    'monto /EB ...',
    'carico motore liminal ... 13% ... 13% ... 13% ... 13%',
    'cerco il corridoio ... <b>ED, dove sei finito?</b>',
    'conto i presenti ... 1 ... 2',
    '<b>qualcuno è già connesso</b>',
    'non è un problema',
    'avvio liminal.exe'
  ];
  var f = fase('<div class="logo">' + LOGO + '</div><div class="nome">liminal<i>.</i>exe</div>' + RUOTA + '<div class="log"></div><div class="piccolo">motore liminal</div>');
  corridoio(L, 0.45);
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
    clearInterval(tl); setTimeout(function () { accesso(); consenso(); }, 450);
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
    v.src = BASE + 'liminal/presentazione.mp4?v=2';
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

  /* il consenso (preferenze.js): una striscia piccola in basso, non ferma l'ingresso. Chi ha gia' scelto non la rivede */
  function consenso() { if (window.Consenso) window.Consenso.chiedi(); }

  /* ore, date e numeri nella lingua scelta */
  function LOC() { return window.Profilo && Profilo.lingua === 'en' ? 'en-GB' : 'it-IT'; }

  /* 2 · l'accesso: la bocca di codice (liminal/bocca.js). Basta un click, o Invio:
     la bocca sorride, spalanca le fauci, dentro si apre un occhio e nella pupilla c'e' il video */
  function accesso() {
    // (il video non si precarica piu': ora e' nel monitor della stanza, e parte se lo premi)
    var d = new Date();
    var ora = d.toLocaleTimeString(LOC(), { hour: '2-digit', minute: '2-digit' });
    var data = d.toLocaleDateString(LOC(), { weekday: 'long', day: 'numeric', month: 'long' });
    L.innerHTML = GRANA;
    if (!window.LiminalBocca) { L.innerHTML = ''; perturbante(); return; }
    var bocca = window.LiminalBocca.monta(L, { base: BASE, ora: ora, data: data });
    corridoio(L, 1); if (CORR) CORR.ritmo(window.Peso && !Peso.tel ? (Peso.leggero ? 160 : 60) : 0);   // dietro la bocca si vede appena: pochi fotogrammi
    var fatto = false;
    function entra() {
      if (fatto) return; fatto = true; removeEventListener('keydown', tasto);
      if (CORR) { CORR.ritmo(0); CORR.corri(1.2); }
      // la musica («Grubbed Host») parte qui, nel clic su ACCEDI: non aspetta la fine dell'animazione.
      // Dentro il gesto, cosi' anche il telefono la lascia suonare
      if (window.Sottofondo) window.Sottofondo.sblocca();
      sottofondo();
      // la bocca si fa nitida e si spalanca; dalla gola sale l'occhio, si apre, ci si entra
      // nella pupilla, e di la' c'e' il sito. Lo spot non parte qui: e' nello schermo con l'occhio
      bocca.apri({ iride: function () { return null; }, fine: function () { sottofondo(); scegli(); } });
    }
    bocca.accedi.addEventListener('click', entra);   // solo ACCEDI: il resto dello schermo muove la bocca
    // la prima volta la striscia dei cookie e' qui sotto: chi accetta, con quel clic fa partire anche la musica
    addEventListener('consenso', function () {
      var C = window.Consenso; if (fatto || !C || !(C.si('youtube') || C.si('telecomando') || C.si('immagini'))) return;
      if (window.Sottofondo) window.Sottofondo.sblocca();
      sottofondo();
    });
    function tasto(e) { if ((e.key === 'Enter' || e.key === ' ') && !(e.target.closest && e.target.closest('.tasti,.consenso,a'))) { e.preventDefault(); entra(); } }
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
    sottofondo(); L.classList.remove('corr-ferma'); L.style.backgroundImage = '';
    if (!document.getElementById('lm-css2')) {
      var st2 = document.createElement('style'); st2.id = 'lm-css2'; st2.textContent = CSS2; document.head.appendChild(st2);
      var st3 = document.createElement('style'); st3.id = 'lm-css3'; st3.textContent = CSS_PORTE; document.head.appendChild(st3);
    }
    LiminalViaggio.stile();
    var co = '#bdb6aa', R = '#c4211c', B = '#e9e2d6';
    var ic = {
      errore: '<svg viewBox="0 0 48 48"><path d="M24 4L45 42H3z" fill="#2a0505" stroke="#ff2a1a" stroke-width="2.5"/><path d="M24 17v13" stroke="#ff3b2b" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="36" r="2.4" fill="#ff3b2b"/></svg>'
    };
    var PORTE = [
      { v: 'classico', n: 'Sito classico', d: 'Il portfolio, dall\u2019inizio alla fine: chi sono, la musica di Radio KaOsS, i visual, le illustrazioni, il codice e i contatti. Comincia da qui.' },
      { v: 'gioco', n: 'Sito 2D', d: 'Un museo in cui si cammina, come in un vecchio videogioco. Ogni stanza \u00e8 un pezzo del mio lavoro, e dentro c\u2019\u00e8 qualcuno con cui parlare. Il primo \u00e8 un pinguino.' },
      { v: 'desktop', n: 'Sito desktop', d: 'Il mio computer, lasciato acceso. Apri le cartelle e trovi i file veri: video, canzoni, disegni, libri e giochi. Il modo pi\u00f9 veloce per cercare una cosa precisa.' },
      { v: 'tre', n: 'Sito 3D', d: 'Una citt\u00e0 in rovina da esplorare in prima persona. Sulla piazza ci sono sei porte, e dietro ognuna un posto diverso: la radio, l\u2019hotel, il cosmo.' }
    ];
    function fotoSito(v) { return BASE + 'liminal/siti/' + v + '.webp?v=' + (v === 'tre' ? 5 : 1); }
    var DIAG = [
      'memoria ......... ok',
      'disco ........... ok',
      'utenti connessi . 2  (tu, e un altro)',
      'artista.exe ..... <b>non risponde</b>',
      'corridoio ....... 14 m ... 31 m ... 77 m ... <b>continua</b>',
      'ultima modifica . 03:33 di domani',
      'finestre aperte . 1 (quella dietro di te)',
      'esito ........... <b>Chiudi gli occhi, ED.</b>'
    ];
    var TELAI = 16, telai = '';
    for (var t = 0; t < TELAI; t++) telai += '<div class="telaio"></div>';
    /* sopra le porte, al posto di «Come vuoi entrare?» (lo dice gia' il menu): la descrizione di servizio, in piccolo */
    var DESCR = 'Benvenuto utente. Visto che il mondo \u00e8 pigro, noi di liminal.exe, corporativa di Emanuele Baccigalupi, abbiamo pensato a una visione divisa e diversa per coloro che hanno bisogni diversi. Clicca l\u2019occhio per saperne di pi\u00f9.';
    var FIRMA = 'Cordiali saluti, liminal.exe';

    L.classList.add('scorre');
    L.setAttribute('tabindex', '-1');
    L.innerHTML = GRANA +
      '<canvas class="rumore" aria-hidden="true"></canvas><canvas class="scie" aria-hidden="true"></canvas>' +
      '<div class="pops" aria-live="polite"></div>' +
      '<div class="pagina">' +
      /* l'occhio, la descrizione, il corridoio coi siti (liminal/viaggio.js). In fondo si spegne tutto, e li' sotto comincia la storia */
      LiminalViaggio.html(PORTE, DESCR, FIRMA) +
      /* 5-9 · la storia, solo immagine: il ragno, la sagoma, il coniglio, il volo, la tela, il loop (liminal/storia.js) */
      // le scene 05-09 e, fra l'una e l'altra, le transizioni (l'occhio, la bocca, l'occhio che tesse, la porta);
      // l'ultimo occhio e' uguale al primo: da li' il loop torna indietro senza che si veda
      ['05', 'occhio', '06', 'bocca', '07', 'tela', '08', 'porta', '09', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22', '23', '24', '25', '26', 'occhio', '10'].map(function (n) { return '<section class="st' + (/\d/.test(n) ? (+n > 10 ? ' nuova' : '') : ' tr') + '" data-n="' + n + '" aria-hidden="true"></section>'; }).join('') +
      /* 10 · in fondo, sotto tutto: la diagnostica. Ci si arriva solo dopo qualche giro del loop;
         si scrive scendendo, fino a «Chiudi gli occhi, ED.» */
      '<section class="diag"><div class="diag-in">' +
      '<div class="cpu">13%<small>artista.exe · processore</small></div>' +
      '<div class="term"><div class="tt"><span>liminal://<b>diagnostica</b></span><span>non interrompere</span></div>' +
      DIAG.map(function (r) { return '<p>&gt; ' + r + '</p>'; }).join('') + '</div>' +
      '</div></section>' +
      /* 11 · e sotto la diagnostica, l'ultima cosa: il corridoio, «Chiudi gli occhi, ED.»; in fondo al corridoio tutto crolla */
      '<section class="corr"><div class="scena">' + telai + '<div class="fondo"><i></i></div>' +
      '<div class="fonte">da <i>anche i conigli hanno le ali</i></div><div class="scritta">' + LIBRO[0] + '</div><div class="metri">corridoio · <b>14</b> m</div></div></section>' +
      '</div>';

    var pagina = L.querySelector('.pagina');
    var rum = L.querySelector('canvas.rumore'), scie = L.querySelector('canvas.scie');
    var pops = L.querySelector('.pops');
    var cpu = L.querySelector('.cpu'), righeDiag = L.querySelectorAll('.term p');
    var corr = L.querySelector('.corr'), elTelai = L.querySelectorAll('.telaio'), scritta = L.querySelector('.scritta'), metri = L.querySelector('.metri b');
    var diag = L.querySelector('.diag'), entraSez = L.querySelector('section.entra'); L.classList.toggle('in-cima', !(L.scrollTop > L.clientHeight * 4));
    var pupilla = L.querySelector('.logo.grande .lm-pupilla'), occhio = L.querySelector('.logo.grande .lm-occhio');
    var titoloOrig = document.title;
    var piccolo = matchMedia('(max-width:600px)').matches;
    var touch = matchMedia('(pointer:coarse)').matches;
    var inferno = null, storia = null, monitor = null, viaggio = LiminalViaggio.avvia({ L: L, sezione: entraSez, porte: PORTE, calmo: calmo, foto: fotoSito, occhio: function () { return monitor && monitor.occhio(); } });

    /* ---- L'ANTICIPO: mentre guardi il quadro di un sito, il sito comincia gia' ad arrivare. Si legge la sua pagina e si
       chiedono in sordina i file che nomina (con le loro versioni, quindi mai quelli vecchi). Chi risparmia dati non anticipa ---- */
    var PAGINE = { classico: 'sito.html', gioco: 'museo.html', desktop: 'desktop/index.html', tre: 'radio-kaoss.html' }, anticipati = {};
    function anticipa(v) {
      var rete = navigator.connection || {}; if (!PAGINE[v] || anticipati[v] || rete.saveData || /2g/.test(rete.effectiveType || '') || !window.fetch) return; anticipati[v] = 1;
      var pag = new URL(BASE + PAGINE[v], location.href), visti = {};
      function chiedi(u, modulo) {
        if (u.origin !== location.origin || visti[u.href]) return; visti[u.href] = 1;
        var l = document.createElement('link'); l.rel = 'prefetch'; l.href = u.href; if (modulo) l.crossOrigin = 'anonymous'; document.head.appendChild(l);
      }
      fetch(pag.href).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
        var D = new DOMParser().parseFromString(t, 'text/html'), principale = null;
        Array.prototype.forEach.call(D.querySelectorAll('script[src],link[rel=stylesheet],link[rel=modulepreload]'), function (e) {
          var u = new URL(e.getAttribute('src') || e.getAttribute('href'), pag), m = e.type === 'module' || e.rel === 'modulepreload'; chiedi(u, m); if (e.type === 'module') principale = u;
        });
        if (principale) return fetch(principale.href).then(function (r) { return r.text(); }).then(function (c) {   // i pezzi del 3D che main.js vuole subito
          var re = /^import [^;]*?from '(\.[^']+)'/gm, m; while ((m = re.exec(c))) chiedi(new URL(m[1], principale), true);
        });
      }).catch(function () { /* arrivera' dopo, come prima */ });
    }
    (function () {
      var n = -1, da = 0, giro = setInterval(function () {
        if (!L.contains(entraSez)) { clearInterval(giro); return; } if (document.hidden) return;
        var f = viaggio.fermata(); if (f !== n) { n = f; da = Date.now(); } else if (f >= 0 && Date.now() - da > 600 && PORTE[f]) anticipa(PORTE[f].v);
      }, 300);
    })();

    /* ---- la scelta: le porte vere aprono, le finte si murano ---- */
    // L resta lo stesso quando si torna da un sito e la pagina si rifa': il clic di prima si toglie, se no se ne aprono due
    if (L.lmClic) L.removeEventListener('click', L.lmClic);
    L.addEventListener('click', L.lmClic = function (e) {
      var b = e.target.closest('.scelta');
      if (b) {
        cadi(b); return;
      }
      // le gocce di codice sotto l'occhio: ci si cade dentro, fino alla descrizione
      if (e.target.closest('.lm-filo')) scorriA(viaggio.lettera, false, 3200);
    });
    /* ci si cade dentro: la camera si tuffa nell'immagine appesa nel corridoio, l'immagine si scompone in caratteri
       e i caratteri si rimettono insieme nel sito vero (scomponi.js) */
    var cadendo = false;
    function riaffiora() { cadendo = false; if (window.Passaggio) Passaggio.riaccendi(); viaggio.riemergi(); }   // chi torna indietro ritrova tutto com'era
    function cadi(b) {
      if (cadendo) return; var v = b.dataset.v, foto = fotoSito(v); if (calmo) { vai(v); return; }
      cadendo = true; var r = b.getBoundingClientRect(), S = window.Scomponi, dentroQui = v === 'classico' || v === 'desktop';
      var o = { da: foto, a: foto, fuoco: [r.left + r.width / 2, r.top + r.height / 2], ritardo: 430 };
      if (dentroQui) o.copri = function (pronto) { vai(v, pronto); setTimeout(riaffiora, 600); };
      else { o.verso = v; o.vai = function () { vai(v); }; }
      viaggio.tuffo(b);
      if (!dentroQui && window.Passaggio) Passaggio.sfuma(1200);   // si cambia pagina: la musica sfuma mentre l'immagine si scompone
      if (S && (dentroQui ? S.passa(o) : S.parti(o))) { if (!dentroQui) { addEventListener('pageshow', function su(e) { if (e.persisted) { removeEventListener('pageshow', su); riaffiora(); } }); setTimeout(riaffiora, 13000); } return; }
      // niente WebGL2: il buio di prima
      var velo = document.createElement('div');
      velo.style.cssText = 'position:fixed;inset:0;z-index:48;background:#000;opacity:0;transition:opacity .34s .44s;pointer-events:none'; L.appendChild(velo);
      setTimeout(function () { velo.style.opacity = '1'; }, 20); setTimeout(function () { vai(v); }, 840);
      setTimeout(function () { riaffiora(); velo.remove(); }, 1900);
    }
    /* lo scorrimento fatto a mano: sul telefono il primo tocco apre lo schermo intero, la pagina cambia misura e quello del
       browser si fermava a meta'. Qui la meta si ricalcola a ogni passo; se tocchi o giri la rotella, si ferma e fai tu */
    var scorr = 0;
    function scorriA(meta, subito, ms) {
      var da = L.scrollTop, t0 = performance.now(), io = ++scorr; if (subito || calmo) { L.scrollTop = meta(); return; }
      (function va(ora) {
        if (io !== scorr || !L.isConnected) return; var p = Math.min(1, Math.max(0, (ora - t0) / (ms || 950))), k = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        L.scrollTop = da + (meta() - da) * k; if (p < 1) requestAnimationFrame(va);
      })(t0);
    }
    ['wheel', 'touchstart'].forEach(function (n) { L.addEventListener(n, function () { scorr++; }, { passive: true }); });
    /* DOVE SI SCEGLIE: nel corridoio, davanti al primo sito. Ci porta la fine dello spot, il tasto che risale, #porte */
    function dovePorte() { return viaggio.scelta(0); }
    function allePorte(subito) {
      if (Math.abs(L.scrollTop - dovePorte()) > 8) scorriA(dovePorte, subito, 1600);
    }
    if (versoPorte) {
      versoPorte = false;
      try { if (location.hash) history.replaceState(history.state, '', location.pathname + location.search); } catch (er) { /* niente */ }
      setTimeout(function () { allePorte(true); }, 60);
    }
    function vai(v, pronto) {
      if (inferno) inferno.ferma();
      if (storia) storia.ferma();
      try { sessionStorage.setItem(CHIAVE, '1'); } catch (er) { /* niente */ }
      document.title = titoloOrig;
      if (v === 'gioco') { location.href = BASE + 'museo.html'; return; }
      if (v === 'tre') { location.href = BASE + 'radio-kaoss.html?stanza=corridoio'; return; }
      // il sito classico e il desktop: si aprono qui sopra, senza cambiare pagina (la musica continua)
      apriDentro(v === 'desktop' ? 'desktop' : 'classico', 'nuova', pronto);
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
    var MAXPOP = piccolo ? 2 : 4, nf = 0;   // poche: il guasto e' nei disegni
    function finestra(testo, subito) {
      if (pops.children.length >= MAXPOP + 4) pops.firstChild.remove();
      var w = document.createElement('div'); w.className = 'pop';
      var vw = innerWidth, vh = innerHeight, larg = Math.min(300, vw * 0.84);
      var x = Math.random() * Math.max(8, vw - larg - 16) + 8;
      // sul computer le finestre si ammucchiano ai lati: le porte vere, al centro, restano libere
      var nellaStoria = storia && storia.inVista();
      if (!subito && vw > 900 && nellaStoria) x = vw - larg - 8 - Math.random() * vw * 0.03;   // nella storia: sul bordo destro
      else if (!subito && vw > 900) x = Math.random() < 0.5 ? Math.random() * vw * 0.12 : vw - larg - Math.random() * vw * 0.12 - 8;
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

    function quante() {   // quante finestre d'errore vuole il guasto
      var vuole = C < 0.18 ? 0 : Math.floor((C - 0.18) / 0.82 * MAXPOP) + 1;
      return storia && storia.inVista() ? 0 : vuole;   // nei disegni niente scritte: le finestre solo in fondo
    }
    function regolaFinestre() {
      var vuole = quante();
      var auto = pops.querySelectorAll('.pop[data-auto="1"]');
      if (auto.length < vuole && (!regolaFinestre.ult || Date.now() - regolaFinestre.ult > 140)) {
        regolaFinestre.ult = Date.now(); finestra();
      } else if (auto.length > vuole) auto[auto.length - 1].remove();
    }

    /* ---- il rumore: righe strappate, blocchi, la faccia ---- */
    var faccia = new Image(); faccia.src = BASE + 'liminal/artista.jpg';
    var rx = rum.getContext('2d'), RW = 0, RH = 0;
    var sx = scie.getContext('2d'), DPR = window.Peso && Peso.leggero ? 0.6 : 1;   // le scie sono sfocate: non serve altro
    function misura() {
      RW = rum.width = Math.ceil(innerWidth / 5); RH = rum.height = Math.ceil(innerHeight / 5);
      scie.width = innerWidth * DPR; scie.height = innerHeight * DPR;
      sx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    misura(); addEventListener('resize', function () { misura(); aggiorna(); });
    var ultimo = 0, fermoR = false;
    function disturbo(ora) {
      if (!document.body.contains(L)) return;
      requestAnimationFrame(disturbo);
      if (document.hidden || calmo || ora - ultimo < 55) return;
      ultimo = ora;
      if (C < 0.03) { if (!fermoR) { fermoR = true; rum.style.opacity = 0; sx.clearRect(0, 0, innerWidth, innerHeight); rum.style.display = scie.style.display = 'none'; } return; }   // finche' e' sano, due tele grandi quanto lo schermo non servono
      if (fermoR) { fermoR = false; rum.style.display = scie.style.display = ''; }
      // le scie del cursore svaniscono: piano quando è guasto, subito quando è sano
      sx.globalCompositeOperation = 'destination-out';
      sx.fillStyle = 'rgba(0,0,0,' + (0.04 + (1 - C) * 0.5) + ')';
      sx.fillRect(0, 0, innerWidth, innerHeight);
      sx.globalCompositeOperation = 'source-over';
      if (C < 0.03) { rum.style.opacity = 0; return; }
      rum.style.opacity = Math.min(0.9, C * 1.05) * (storia && storia.inVista() ? 0.22 : 1);
      rx.clearRect(0, 0, RW, RH);
      var n = Math.floor(2 + C * 26), k, y, h;
      for (k = 0; k < n; k++) {
        y = Math.random() * RH; h = 1 + Math.random() * (1 + C * 5);
        rx.fillStyle = Math.random() < 0.3 ? 'rgba(196,33,28,' + (0.3 + C * 0.5) + ')' : 'rgba(' + (Math.random() < 0.5 ? '200,190,184' : '233,226,214') + ',' + (0.08 + C * 0.3) + ')';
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
    L.addEventListener('scroll', function () { if (!L.contains(corr)) return; if (!inCoda) { inCoda = true; requestAnimationFrame(aggiorna); } }, { passive: true });
    /* IL LOOP ETERNO: dopo la 09 c'e' l'occhio, poi la 10 (il bambino col sole, il mare, la spiaggia); in fondo alla 10 si torna
       in fondo al primo occhio, uguale, e da li' alla 06: si scende per sempre senza che si veda il salto.
       Ogni giro il programma e' piu' corrotto; dopo il terzo il loop si apre: sotto c'e' la diagnostica,
       poi il corridoio («Chiudi gli occhi, ED.»), in fondo al quale liminal.exe crolla e riparte dall'alto */
    var GIRI = 3, cicli = 0, crollando = false, tutte = L.querySelectorAll('section.st'), sUlt = tutte[tutte.length - 1];   // la 10 (il bambino, il sole, il mare, la spiaggia) chiude il giro: poi si torna alla 06
    function giro09(top, vh) {
      if (!sUlt || crollando || cicli >= GIRI) return top;   // dopo qualche giro il loop si apre: sotto c'e' la diagnostica
      var fineU = sUlt.offsetTop + sUlt.offsetHeight - vh;
      if (top < fineU) return top;
      cicli++;
      top = alla06() - vh + (top - fineU);
      L.scrollTop = top;
      if (storia) storia.scossa();
      return top;
    }
    function aggiorna() {
      if (!L.contains(corr)) return;   // gestore di un liminal vecchio (prima del sito classico): non tocca niente
      inCoda = false;
      var vh = L.clientHeight, top = giro09(L.scrollTop, vh), max = L.scrollHeight - vh;
      var ini = entraSez.offsetTop + entraSez.offsetHeight - vh * 0.5;   // il guasto comincia oltre il corridoio
      viaggio.scorri(top); L.classList.toggle('in-cima', top < ini - vh * 0.5);   // finche' si sceglie, la sfera rossa del menu si vede sempre
      C = lim((top - ini) / Math.max(1, max - ini) + cicli * 0.12);
      // la 10 (il bambino e il sole) si guarda pulita: il guasto si placa, e torna dopo
      var s10 = L.querySelector('section.st[data-n="10"]');
      var in10 = s10 && top > s10.offsetTop - vh * 0.5 && top < s10.offsetTop + s10.offsetHeight - vh * 1.1;
      if (in10) C = Math.min(C, 0.1);
      L.classList.toggle('lm-dipinto', !!in10);   // la 10 e' dipinta: niente righe del monitor sopra
      if (inferno) inferno.scorri(top, C);
      pagina.style.setProperty('--c', C.toFixed(3));
      // la diagnostica si scrive scendendo (in fondo, sotto la storia)
      var pdg = lim((top - diag.offsetTop) / Math.max(1, diag.offsetHeight - vh)), pd = lim(pdg / 0.8);
      var on = Math.ceil(pd * righeDiag.length);
      for (var k = 0; k < righeDiag.length; k++) righeDiag[k].classList.toggle('on', k < on);
      var v = Math.round(13 + Math.pow(pd, 2.2) * 9986);

      cpu.firstChild.nodeValue = v + '%';
      cpu.classList.toggle('rossa', v > 100);
      // il corridoio: i telai vengono incontro, uno dopo l'altro
      var pc = lim((top - corr.offsetTop) / (corr.offsetHeight - vh));
      if (pc > 0.97 && !crollando) crollo();   // in fondo al corridoio: liminal.exe crolla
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
      metri.textContent = Math.round(14 + Math.pow(pc, 2.4) * 9000).toLocaleString(LOC());
      // il titolo della scheda
      document.title = C > 0.78 ? 'liminal.exe (Non risponde)' : C > 0.5 ? 'liminal.exe — errore' : titoloOrig;
      regolaFinestre();
      if (C > 0.18 && pops.querySelectorAll('.pop[data-auto="1"]').length < quante()) {
        setTimeout(aggiorna, 150);   // ne mancano ancora: arrivano una dopo l'altra
      }
    }
    aggiorna();

    /* ---- TORNA ALLE PORTE: scesi nella storia (che non finisce mai: e' un loop), si risale con un tasto solo.
       Il tasto e' grande, in basso a destra, e c'e' sempre appena sei sotto le porte (anche senza muovere il mouse).
       Anche il tasto Home (o Inizio) della tastiera riporta alle porte. ---- */
    var risali = document.createElement('button');
    risali.type = 'button'; risali.className = 'lm-risali'; risali.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 5 L35 22 H25 V35 H15 V22 H5 Z" fill="#c4211c"/></svg>';
    risali.setAttribute('aria-label', 'torna alle porte: la scelta dei siti'); risali.title = 'torna su';
    L.appendChild(risali);
    function tornaPorte() {
      cicli = 0; crollando = false;
      pops.innerHTML = ''; sx.clearRect(0, 0, innerWidth, innerHeight);
      var dove = dovePorte();
      try { L.scrollTo({ top: dove, behavior: 'instant' }); } catch (e) { /* niente */ }
      L.scrollTop = dove; aggiorna();
    }
    risali.addEventListener('click', function (e) { e.stopPropagation(); tornaPorte(); });
    function mostraRisali() { risali.classList.toggle('on', L.contains(corr) && !L.querySelector('.crollo') && L.scrollTop > entraSez.offsetTop + entraSez.offsetHeight - L.clientHeight * 0.45); }
    L.addEventListener('scroll', mostraRisali, { passive: true }); mostraRisali();
    addEventListener('keydown', function (e) {
      if (!L.contains(corr) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Home' && L.scrollTop > dovePorte() + L.clientHeight * 6) { e.preventDefault(); tornaPorte(); }
    });

    /* ---- in fondo: il loop, e il crollo ---- */
    function avviso(t) {
      var a = document.createElement('div'); a.className = 'avviso'; a.textContent = t; L.appendChild(a);
      setTimeout(function () { a.remove(); }, 3200);
    }
    // il loop eterno: si torna alla 06, la sagoma (goto 06), non in cima
    function alla06() { var s6 = L.querySelector('section.st[data-n="06"]'); return s6 ? s6.offsetTop : 0; }
    function daCapo(t, goto06) {
      cicli = 0; crollando = false;
      pops.innerHTML = ''; sx.clearRect(0, 0, innerWidth, innerHeight);
      var dove = goto06 ? alla06() : 0;
      try { L.scrollTo({ top: dove, behavior: 'instant' }); } catch (e) { /* niente */ }   // ferma anche uno scorrimento morbido ancora in corso
      L.scrollTop = dove; aggiorna();
      document.title = titoloOrig;
      if (t) avviso(t);
      if (goto06) return;
    }
    function crollo() {
      crollando = true;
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
          daCapo('Apro la porta e respiro.');   // liminal.exe si riavvia: si torna in alto
        }
      }, 85);
    }

    /* ---- LO SCHERMO CON L'OCCHIO: niente stanza, niente 3D. Un solo schermo, in cima alla
       scelta: dentro c'e' l'occhio di codice (liminal/bocca.js, in piccolo). Lo premi: la
       pupilla si allarga e dentro parte lo spot (liminal/presentazione.mp4), con l'audio.
       Lo premi di nuovo e si ferma; finito, torna l'occhio ---- */
    monitor = schermo(L.querySelector('.lm-schermo'), function () { allePorte(true); }, function () { return viaggio.uscita().campione; });

    /* ---- l'inferno dietro lo schermo (liminal/inferno.js): la camera si allontana e il
       monitor sta su una scrivania, davanti all'inferno. Si carica dopo, a parte ---- */
    if (!calmo) {
      var si = document.createElement('script'); si.src = BASE + 'liminal/inferno.js?v=26';
      si.onload = function () {
        if (!window.LiminalInferno || !document.body.contains(L)) return;
        inferno = LiminalInferno.avvia({ L: L, sezione: L.querySelector('section.entra'), base: BASE, viaggio: viaggio, daCapo: function () { daCapo(); } });
        if (inferno) inferno.scorri(L.scrollTop, C);
      };
      document.head.appendChild(si);
    }

    /* ---- la corda, a destra, sul computer (liminal/carrucola.js): si tira e la pagina scende. Un clic porta alla prossima fermata ---- */
    var sc = document.createElement('script'); sc.src = BASE + 'liminal/carrucola.js?v=1';
    sc.onload = function () {
      if (!window.LiminalCarrucola || !document.body.contains(L)) return;
      LiminalCarrucola.avvia({ L: L, calmo: calmo, prossima: function () {
        var t = L.scrollTop + 8, vh = L.clientHeight, m = [viaggio.lettera()], i; for (i = 0; i < PORTE.length; i++) m.push(viaggio.scelta(i));
        for (i = 0; i < m.length; i++) if (m[i] > t + vh * 0.12) { scorriA((function (n) { return function () { return n ? viaggio.scelta(n - 1) : viaggio.lettera(); }; })(i), false, i ? 1500 : 3200); return; }
        var meta = L.scrollTop + vh * 1.15; scorriA(function () { return meta; }, false, 1700);
      } });
    };
    document.head.appendChild(sc);

    /* ---- la storia di codice (liminal/storia.js): le bozze 05-09 riscritte coi caratteri,
       guaste quanto il resto della pagina. Si carica dopo, a parte ---- */
    var ss = document.createElement('script'); ss.src = BASE + 'liminal/storia.js?v=42';
    ss.onload = function () {
      if (!window.LiminalStoria || !document.body.contains(L)) return;
      storia = LiminalStoria.avvia({ L: L, sezioni: L.querySelectorAll('section.st'), guasto: function () { return C; }, giri: function () { return cicli; }, calmo: calmo, uscita: viaggio.uscita });
    };
    document.head.appendChild(ss);
  }

  function schermo(el, dopo, campione) {
    if (!el) return null;
    if (!document.getElementById('lm-css-schermo')) {
      var st = document.createElement('style'); st.id = 'lm-css-schermo';
      st.textContent =
        /* niente schermo: l'occhio sta sospeso nel buio, tenuto su dai fili (intorno all'occhio il fondo e' trasparente) */
        '#liminal .lm-schermo{position:relative;width:min(520px,88vw);aspect-ratio:4/3;margin:6px auto 4px;background:transparent;overflow:hidden;cursor:pointer;' +
        'border:0;-webkit-tap-highlight-color:transparent;outline:none;touch-action:manipulation;will-change:transform}' +
        '#liminal .lm-schermo:focus-visible{outline:1px dashed rgba(196,33,28,.6);outline-offset:-1px}' +
        '#liminal .lm-schermo .lm-occhio-box{position:absolute;inset:0}' +
        '#liminal .lm-schermo:not(.va):not(.su-occhio),#liminal .lm-schermo:not(.va):not(.su-occhio) .bocca.mini{cursor:default}' +
        /* premuto: lo schermo si allarga fino a riempire tutto, e dentro va lo spot */
        '#liminal .lm-schermo.grande{position:fixed;z-index:2147483000;margin:0;background:#000;transform:none!important;transition:left .55s cubic-bezier(.7,0,.2,1),top .55s cubic-bezier(.7,0,.2,1),width .55s cubic-bezier(.7,0,.2,1),height .55s cubic-bezier(.7,0,.2,1)}' +
        '#liminal .lm-schermo.grande video{object-fit:contain}' +
        '#liminal .lm-schermo .lm-chiudi{position:absolute;top:calc(12px + env(safe-area-inset-top,0px));right:14px;z-index:3;display:none;font:11px Consolas,monospace;letter-spacing:.2em;text-transform:uppercase;color:#fff;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.3);padding:8px 12px;pointer-events:none}' +
        '#liminal .lm-schermo.grande.va .lm-chiudi{display:block}' +
        '#liminal .lm-posto{display:block;width:min(520px,88vw);aspect-ratio:4/3;margin:6px auto 4px}' +
        '#liminal .lm-schermo video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000;opacity:0;pointer-events:none}' +
        '#liminal .lm-schermo video.si{opacity:1}' +
        '#liminal .lm-schermo.grande::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.18) 0 1px,transparent 1px 3px)}' +
        '#liminal section.entra .logo.grande{display:none}' +
        '' +
        /* in cima l'occhio, sotto le porte. Sul computer la prima schermata e' SOLO l'occhio, grande;
           un clic altrove fa scendere alle porte (la scritta in basso lo dice) */
        '#liminal .lm-giu{display:none;z-index:2;pointer-events:none}' +
        '#liminal section.entra{padding:0;gap:0;justify-content:flex-start}' +
        /* l'inchiostro di codice: dietro a tutto, anche allo schermo (che lo copre: esce dal suo bordo di sotto) */
        '#liminal .lm-schermo:not(.grande){z-index:1}' +
        '@media (min-width:901px){#liminal section.entra>.viso{bottom:auto;height:100vh;height:100svh;' +
        /* la faccia dietro l'occhio: senza lo schermo davanti si vedrebbero i bordi della foto, cosi' sfuma nel buio */
        '-webkit-mask-image:radial-gradient(circle calc(min(90vh,90vw) * .5) at 50% 48%,#000 45%,transparent 100%);mask-image:radial-gradient(circle calc(min(90vh,90vw) * .5) at 50% 48%,#000 45%,transparent 100%)}}' +
        /* sul telefono la faccia sta dietro l'occhio e dietro le porte: senza lo schermo si vedrebbero i suoi bordi */
        '@media (max-width:900px){#liminal section.entra>.viso{display:none}}';
      document.head.appendChild(st);
    }
    var box = el.querySelector('.lm-occhio-box'), v = el.querySelector('video'), occhio = null, va = false;
    var chiudi = document.createElement('span'); chiudi.className = 'lm-chiudi'; chiudi.textContent = 'tocca per chiudere \u2715'; el.appendChild(chiudi);
    var posto = null;   // il buco che resta nella pagina mentre lo schermo e' grande
    function allarga(subito) {
      var r = el.getBoundingClientRect();
      posto = document.createElement('div'); posto.className = 'lm-posto';
      el.parentNode.insertBefore(posto, el);
      el.style.left = r.left + 'px'; el.style.top = r.top + 'px'; el.style.width = r.width + 'px'; el.style.height = r.height + 'px';
      if (subito) el.style.transition = 'none';
      el.classList.add('grande');
      L.appendChild(el);   // fuori dalla pagina che scorre: copre tutto
      void el.offsetWidth;
      el.style.left = '0px'; el.style.top = '0px'; el.style.width = innerWidth + 'px'; el.style.height = innerHeight + 'px';
    }
    function rimpicciolisci(subito) {
      if (!posto) return;
      var r = posto.getBoundingClientRect();
      el.style.left = r.left + 'px'; el.style.top = r.top + 'px'; el.style.width = r.width + 'px'; el.style.height = r.height + 'px';
      var p = posto; posto = null;
      function aPosto() {
        el.classList.remove('grande'); el.removeAttribute('style');
        if (p.parentNode) { p.parentNode.insertBefore(el, p); p.remove(); }
      }
      if (subito) aPosto(); else setTimeout(aPosto, 560);
    }
    addEventListener('resize', function () { if (posto) { el.style.width = innerWidth + 'px'; el.style.height = innerHeight + 'px'; } });
    v.src = BASE + 'liminal/presentazione.mp4?v=2';
    function monta() { if (!window.LiminalBocca || !LiminalBocca.mini) return; box.innerHTML = ''; occhio = LiminalBocca.mini(box); }
    monta();
    /* quello che si vede adesso, un colore per carattere: il corridoio, e sopra l'occhio dov'e' */
    function vista(f, w, h) {
      var c = campione && campione();
      if (c) {
        try {   // le righe del corridoio partono dal basso
          var px = c(w, h), im = f.createImageData(w, h), y; for (y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
          for (y = 3; y < im.data.length; y += 4) im.data[y] = 255; f.putImageData(im, 0, 0);
        } catch (e) { /* si resta col buio */ }
      }
      var t = !va && el.querySelector('.lm-occhio-box canvas'); if (!t) return;
      var r = t.getBoundingClientRect(); f.drawImage(t, r.left / innerWidth * w, r.top / innerHeight * h, r.width / innerWidth * w, r.height / innerHeight * h);
    }
    function film(f, w, h) { if (window.Scomponi) Scomponi.copre(f, v, w, h, true); }
    function spegni(subito) {
      va = false; el.classList.remove('va');
      try { v.pause(); } catch (e) { /* niente */ }
      // finito o saltato: dietro lo spot, che copre ancora tutto, la pagina scende alle porte;
      // poi lo schermo torna al suo posto (lassu') e sotto ci sono le porte da cliccare
      if (dopo) dopo();
      rimpicciolisci(subito);
      v.style.clipPath = ''; v.style.webkitClipPath = ''; v.classList.remove('si');
      monta();
    }
    /* si esce: il fotogramma si scompone e diventa il corridoio, davanti ai siti */
    function ferma(e) {
      if (!va || (window.Scomponi && Scomponi.attiva())) return;
      var S = window.Scomponi, fuoco = e && e.clientX ? [e.clientX, e.clientY] : null;
      if (S && !document.hidden && S.passa({ da: film, a: vista, fuoco: fuoco, copri: function (pronto) { if (va) spegni(true); setTimeout(pronto, 260); } })) return;
      spegni();
    }
    el.lmFerma = function () { if (va) spegni(true); };
    function premi(e) {
      if (va) { ferma(e); return; }
      var r = el.getBoundingClientRect(), S = window.Scomponi;
      if (S && S.attiva()) return;
      // l'occhio si scompone (dalla pupilla) e i caratteri si rimettono insieme nel video, che intanto e' gia' partito
      var passa = !!occhio && S && S.passa({ da: function (f, w, h) { var x = va; va = false; vista(f, w, h); va = x; }, a: film, vivo: true, fuoco: [r.left + r.width / 2, r.top + r.height / 2],
        copri: function (pronto) {
          if (!va) { pronto(); return; }
          if (!posto) allarga(true); box.innerHTML = ''; occhio = null; v.classList.add('si');
          var n = 0; (function aspetta() { if (v.readyState >= 2 || n++ > 40) pronto(); else setTimeout(aspetta, 100); })();
        } });
      va = true; el.classList.add('va');
      if (!passa) allarga();
      // si parte SUBITO, dentro il tocco: e' l'unico modo perche' il telefono lasci suonare.
      // Il video c'e' gia', nascosto dietro l'occhio: la pupilla lo scopre
      try {
        v.currentTime = 0; v.muted = false;
        var pr = v.play();
        if (pr && pr.catch) pr.catch(function () { v.muted = true; v.play().catch(function () { }); });
      } catch (er) { /* niente */ }
      if (passa) return;
      if (!occhio) { v.classList.add('si'); return; }
      occhio.apri({
        iride: function () { v.classList.add('si'); return v; },
        fine: function () { occhio = null; }
      });
    }
    v.addEventListener('ended', ferma);
    // a riposo parte solo se tocchi l'occhio (l'iride o il bianco): il buio intorno porta alle porte, come il resto della pagina
    function sullOcchio(e) {
      if (va || !occhio || !occhio.tocca) return true;
      var r = box.getBoundingClientRect();
      if (!r.width || !r.height) return true;
      // lo schermo puo' essere scalato (la camera dell'inferno): si torna ai pixel del contenitore
      return occhio.tocca((e.clientX - r.left) * box.clientWidth / r.width, (e.clientY - r.top) * box.clientHeight / r.height);
    }
    el.addEventListener('click', function (e) {
      if (!sullOcchio(e)) { e.fuoriOcchio = true; return; }
      e.stopPropagation(); premi(e);
    });
    el.addEventListener('pointermove', function (e) { el.classList.toggle('su-occhio', sullOcchio(e)); }, { passive: true });
    el.addEventListener('pointerleave', function () { el.classList.remove('su-occhio'); });
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); premi(); } });
    // se si esce (sito classico o desktop), lo spot si ferma
    document.addEventListener('visibilitychange', function () { if (document.hidden && va) { if (window.Scomponi) Scomponi.basta(); spegni(); } });
    return { occhio: function () { return va ? null : occhio; } };
  }

})();
