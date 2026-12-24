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
    '#liminal.lm-dipinto::before{opacity:.15}#liminal::before{content:"";position:absolute;inset:0;z-index:50;transition:opacity .8s;pointer-events:none;background:repeating-linear-gradient(to bottom,rgba(0,0,0,.28) 0 1px,transparent 1px 3px),radial-gradient(ellipse at center,transparent 45%,rgba(0,0,0,.75) 100%)}' +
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
    '#liminal canvas.lm-corr{position:absolute;left:0;top:0;width:100%;height:100%;display:block;pointer-events:none}' +
    '#liminal .lm-corr-box{position:absolute;inset:0;z-index:0;pointer-events:none}' +
    '#liminal .lm-corr-box .fermo{position:sticky;top:0;height:100vh;height:100svh;overflow:hidden}' +
    '#liminal .tratto>.lm-corr-box::after{content:"";position:absolute;left:0;right:0;bottom:0;height:46vh;background:linear-gradient(transparent,#030303)}' +
    '#liminal .marca{position:absolute;left:0;right:0;top:max(7vh,calc(env(safe-area-inset-top,0px) + 40px));z-index:4;pointer-events:none;font:200 min(15vw,24vh)/1 "Segoe UI",system-ui,sans-serif;letter-spacing:-.045em;color:#fff4e4;text-shadow:.014em 0 rgba(255,24,40,.75),-.014em 0 rgba(120,255,140,.4),0 0 .5em rgba(255,40,24,.5);animation:lmMarca 6.5s infinite;transition:opacity .4s}' +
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
  function corridoio(dove, luce, fuga) { CORR = window.LiminalCorridoio ? window.LiminalCorridoio.monta(dove) : null; if (CORR) { CORR.luce(luce); CORR.fuga(fuga); dove.insertBefore(CORR.el, dove.firstChild); } }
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
     In cima le quattro porte, subito usabili. Chi scende entra
     subito nella storia in loop, e in fondo, dopo qualche giro, la diagnostica, il
     corridoio che si allunga («Chiudi gli occhi, ED.») e il crollo.
     Più si scende più liminal.exe si rompe (C va da 0 a 1): righe
     strappate, finestre d'errore che si moltiplicano, il cursore che
     lascia la scia, il titolo della scheda che «non risponde».
     Risalendo torna tutto a posto. Le porte vere funzionano sempre.
     ============================================================ */
  /* LE PORTE SONO PORTE: quattro ante in fila, nel corridoio (liminal/corridoio.js). Sono socchiuse e ne esce luce;
     passandoci sopra si aprono, e dietro c'e' la stanza scritta in caratteri (liminal/porte.js). Un clic e ci cadi dentro.
     Sul telefono stanno due per riga, gia' piu' aperte (li' non c'e' un «passarci sopra»). */
  var CSS_PORTE = '' +
    '#liminal .lm-porte .descr{max-width:min(640px,92vw);margin:0;font:13px/1.7 Consolas,"Lucida Console",monospace;letter-spacing:.02em;color:#d8cfc4;text-align:center;text-shadow:0 0 10px #000,0 0 3px #000;padding:14px 26px;background:radial-gradient(closest-side,rgba(0,0,0,.82),rgba(0,0,0,.6) 60%,transparent)}' +
    '#liminal .lm-porte .descr i{display:block;margin-top:6px;font-style:normal;letter-spacing:.14em;color:#ff5a4a}' +
    '#liminal .lm-porte .sotto{font:12px Consolas,"Lucida Console",monospace;letter-spacing:.2em;color:#ff5a4a;margin-top:-10px}' +
    '#liminal .lm-porte .scelte{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(18px,3vw,52px);width:min(1120px,94vw);perspective:1300px}' +
    '#liminal .lm-porte .scelta{--g:-36deg;--l:255,60,44;position:relative;display:block;padding:0;background:none;border:0;border-radius:0;backdrop-filter:none;-webkit-backdrop-filter:none;overflow:visible;color:#efe9e1;text-align:center;transform-style:preserve-3d;transition:transform .6s cubic-bezier(.2,.8,.2,1)}' +
    '#liminal .lm-porte .scelta::after{display:none}' +
    '#liminal .lm-porte .scelta[data-v=classico]{--l:240,226,200}#liminal .lm-porte .scelta[data-v=desktop]{--l:120,255,130}' +
    '#liminal .lm-porte .scelta:hover,#liminal .lm-porte .scelta:focus-visible{--g:-74deg;background:none;outline:none;animation:none;transform:translateZ(46px)}' +
    '#liminal .lm-porte .vano{position:relative;display:block;aspect-ratio:.6;max-height:52vh;margin:0 auto;border:9px solid #171110;border-bottom:0;box-shadow:inset 0 0 0 1px #000,0 0 0 1px #3a2a26,0 0 44px rgba(var(--l),.2),0 26px 40px rgba(0,0,0,.8);transform-style:preserve-3d;background:#000;transition:box-shadow .5s}' +
    '#liminal .lm-porte .scelta:hover .vano,#liminal .lm-porte .scelta:focus-visible .vano{box-shadow:inset 0 0 0 1px #000,0 0 0 1px rgba(var(--l),.9),0 0 110px rgba(var(--l),.5),0 26px 40px rgba(0,0,0,.8)}' +
    '#liminal .lm-porte .vano canvas{position:absolute;inset:0;width:100%;height:100%;display:block}' +
    '#liminal .lm-porte .vano::after{content:"";position:absolute;inset:0;box-shadow:inset 0 0 46px 14px rgba(0,0,0,.85);pointer-events:none}' +
    '#liminal .lm-porte .anta{position:absolute;inset:0;z-index:2;transform-origin:0 50%;transform:rotateY(var(--g));transition:transform .75s cubic-bezier(.2,.9,.25,1);backface-visibility:visible;' +
    'background:linear-gradient(90deg,rgba(0,0,0,.6),transparent 12% 88%,rgba(255,220,200,.09)),linear-gradient(#0000 6%,#0a0606 6% 6.6%,#0000 6.6% 44%,#0a0606 44% 44.6%,#0000 44.6% 52%,#0a0606 52% 52.6%,#0000 52.6% 94%,#0a0606 94% 94.6%,#0000 94.6%),linear-gradient(100deg,rgba(var(--l),.03) 40%,rgba(var(--l),.28)),repeating-linear-gradient(91deg,#3d2521 0 3px,#321d1a 3px 7px,#452b26 7px 9px);box-shadow:inset 0 0 0 1px #4a342e,inset 0 0 40px rgba(0,0,0,.7)}' +
    '#liminal .lm-porte .anta::before{content:"";position:absolute;right:8%;top:47%;width:11px;height:11px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3dc,#a5834e 45%,#2c1c0c);box-shadow:0 0 0 3px #120b09}' +
    '#liminal .lm-porte .anta .cod{position:absolute;left:50%;top:18%;transform:translateX(-50%);font:700 clamp(30px,3.6vw,54px)/1 Consolas,"Lucida Console",monospace;letter-spacing:0;color:rgba(var(--l),.9);text-shadow:0 0 18px rgba(var(--l),.6)}' +
    /* la luce che esce, stesa sul pavimento */
    '#liminal .lm-porte .luce{position:relative;display:block;height:54px;margin:0 -22%;background:linear-gradient(rgba(var(--l),.5),transparent);clip-path:polygon(20% 0,80% 0,100% 100%,0 100%);opacity:.5;filter:blur(5px);transition:opacity .5s}' +
    '#liminal .lm-porte .scelta:hover .luce,#liminal .lm-porte .scelta:focus-visible .luce{opacity:1}' +
    '#liminal .lm-porte .scelta .nm{position:relative;display:block;margin-top:-34px;transition:transform .5s cubic-bezier(.2,.8,.2,1)}' +
    '#liminal .lm-porte .scelta b{display:block;font:600 clamp(19px,2vw,28px)/1.1 "Segoe UI",system-ui,sans-serif;letter-spacing:.01em;color:#fff6ea;text-shadow:0 0 12px #000,0 2px 4px #000}' +
    '#liminal .lm-porte .scelta .nm span{display:block;margin-top:7px;font:13px/1.45 Consolas,"Lucida Console",monospace;letter-spacing:0;color:#d0c5ba;text-shadow:0 0 8px #000,0 0 3px #000}' +
    '#liminal .lm-porte .scelta:hover b,#liminal .lm-porte .scelta:focus-visible b{text-shadow:3px 0 rgba(255,20,50,.7),-3px 0 rgba(120,255,140,.35),0 0 12px #000}' +
    '#liminal .lm-porte .piccolo{display:none}' +
    /* si cade dentro: la porta si spalanca e la pagina le va incontro */
    '#liminal section.entra .lm-porte{transform-origin:var(--px,50%) var(--py,50%)}' +
    '#liminal section.entra .lm-porte.cade{transform:scale(9);transition:transform .8s cubic-bezier(.7,0,.9,.4)}' +
    '#liminal .lm-porte.cade .descr,#liminal .lm-porte.cade .sotto,#liminal .lm-porte.cade .nm,#liminal .lm-porte.cade .scelta:not(.presa){opacity:0;transition:opacity .25s}#liminal .lm-porte.cade .presa{--g:-108deg}' +
    '@media (hover:none){#liminal .lm-porte .scelta{--g:-46deg}#liminal .lm-porte .scelta.qui{--g:-74deg}}' +
    '@media (max-width:900px){#liminal .lm-porte .scelte{grid-template-columns:repeat(2,minmax(0,1fr));gap:20px 30px;width:min(520px,88vw)}#liminal .lm-porte .scelta{flex-direction:initial;padding:0}#liminal .lm-porte .vano{max-height:46vh}#liminal .lm-porte .scelta .nm span{font-size:12px}}' +
    '@media (min-width:600px) and (max-height:560px){#liminal .lm-porte .scelte{grid-template-columns:repeat(4,minmax(0,1fr));width:min(700px,90vw)}#liminal .lm-porte .descr{font-size:11px}}' +
    '@media (prefers-reduced-motion:reduce){#liminal .lm-porte .anta,#liminal .lm-porte .scelta{transition:none}}';
  /* LA MOSTRA: sotto le porte il corridoio continua, e ogni sezione del sito ti viene incontro su uno schermo appeso
     (lo disegna liminal/corridoio.js). Qui stanno le parole, vere, e la porta per entrarci. `s` e' l'ancora in sito.html */
  var SALE = [
    { s: 'bio', t: 'Chi sono', k: 'Emanuele Baccigalupi', d: 'Nato a Carrara nel 2001. Teatro, musica e arti visive: suono e immagine fusi in esperienze immersive.' },
    { s: 'kaoss', t: 'Radio KaOsS', k: 'serie di corti', d: 'Una radio per una generazione che non stringe niente. Edward Faith e Charles in onda.' },
    { s: 'cosmo', t: 'Memorie del Cosmo', k: 'corto sperimentale', d: 'L\u2019utopia di un astronauta che ha ucciso Dio, dai frammenti di un universo in rovina.' },
    { s: 'visual-ai', t: 'Visual & AI', k: 'video', d: 'Dodici visioni: Nadia, il Pagliaccio, Madama Morte, la Lettera di Dio.' },
    { s: 'interattivo', t: 'Codice', k: 'giochi e codice', d: 'Giochi da attraversare: il Subconscio, Lucidus, i livelli con la webcam e il suono.' },
    { s: 'illustrations', t: 'Illustrazioni', k: 'archivio', d: 'Quelle appese ai muri qui intorno: Protezione, Ricorda chi sei, Nascondi le mani.' },
    { s: 'portfolio', t: 'Zona Larga', k: 'i file dell\u2019artista', d: 'Un computer lasciato acceso. Dentro, le cartelle vere.' },
    { s: 'contact', t: 'Contatti', k: 'collaborazioni', d: 'Progetti multimediali, installazioni sonore, regia. Qualcuno risponde.' }
  ];
  var CSS_MOSTRA = '' +
    '#liminal .tratto{position:relative}' +
    '#liminal .mostra{position:relative;z-index:2}' +
    '#liminal .sala{position:relative;height:165vh;height:165svh;--v:0}' +
    '#liminal .sala .in{position:sticky;top:0;height:100vh;height:100svh;overflow:hidden;pointer-events:none}' +
    '#liminal .sala .tx{position:absolute;top:50%;right:5vw;width:min(42vw,720px);text-align:left;opacity:var(--v);transform:translateY(calc(-50% + (1 - var(--v))*44px));visibility:hidden}' +
    '#liminal .sala:nth-child(even) .tx{right:auto;left:5vw}' +
    '#liminal .sala .tx::before{content:"";position:absolute;z-index:-1;inset:-90px -8vw;background:radial-gradient(closest-side,rgba(0,0,0,.82),rgba(0,0,0,.55) 55%,rgba(0,0,0,0))}' +
    '#liminal .sala.su .tx{visibility:visible}' +
    '#liminal .sala .k{display:flex;align-items:baseline;gap:16px;font:14px Consolas,"Lucida Console",monospace;letter-spacing:.06em;color:#f3e6d8;text-shadow:0 0 8px #000,0 0 3px #000}' +
    '#liminal .sala .k b{font:700 clamp(26px,3vw,44px)/1 Consolas,"Lucida Console",monospace;color:#ff4a3a;text-shadow:0 0 18px rgba(255,40,24,.7),0 0 4px #000}' +
    '#liminal .sala h2{margin:.12em 0 .22em -.04em;padding:0;font:200 clamp(50px,7.4vw,132px)/.9 "Segoe UI",system-ui,sans-serif;letter-spacing:-.045em;color:#fff6ea;text-transform:none;text-wrap:balance;text-shadow:.016em 0 rgba(255,24,40,.75),-.016em 0 rgba(120,255,140,.4),0 0 .28em rgba(0,0,0,.95),0 0 .08em #000}' +
    '#liminal .sala p{margin:0 0 26px;max-width:32em;font:clamp(16px,1.35vw,20px)/1.5 "Segoe UI",system-ui,sans-serif;color:#f0e4d6;text-shadow:0 0 10px #000,0 0 4px #000,0 1px 2px #000}' +
    '#liminal .sala a{display:inline-flex;align-items:center;gap:14px;pointer-events:auto;padding:15px 30px;font:600 17px "Segoe UI",system-ui,sans-serif;color:#fff6ea;text-decoration:none;background:rgba(150,16,12,.72);border:1px solid #ff4a3a;transition:background .25s,box-shadow .25s,transform .25s}' +
    '#liminal .sala a:hover,#liminal .sala a:focus-visible{background:#d8281c;box-shadow:0 0 50px rgba(255,50,30,.65);outline:none;transform:translateX(6px)}' +
    /* la piantina: i pallini di lato, per saltare da una sala all'altra */
    '#liminal .piantina{position:fixed;right:14px;top:50%;z-index:43;display:flex;flex-direction:column;transform:translateY(-50%);opacity:0;pointer-events:none;transition:opacity .4s}' +
    '#liminal .piantina.on{opacity:1;pointer-events:auto}' +
    '#liminal .piantina button{position:relative;width:30px;height:30px;padding:0;background:none;border:0}' +
    '#liminal .piantina button::before{content:"";position:absolute;left:11px;top:11px;width:8px;height:8px;background:#8b7f76;transition:transform .25s,background .25s}' +
    '#liminal .piantina button.qui::before{background:#ff4a3a;transform:scaleX(1.9);box-shadow:0 0 14px #ff4a3a}' +
    '#liminal .piantina button span{position:absolute;right:34px;top:4px;padding:2px 9px;white-space:nowrap;font:14px/1.5 "Segoe UI",system-ui,sans-serif;color:#fff6ea;background:rgba(0,0,0,.82);opacity:0;pointer-events:none;transition:opacity .2s}' +
    '#liminal .piantina button:hover span,#liminal .piantina button:focus-visible span{opacity:1}#liminal .piantina button:focus-visible{outline:1px solid #ff4a3a}' +
    '#liminal .lm-porte .avanti{margin:4px 0 0;padding:10px 20px;background:rgba(0,0,0,.6);border:0;font:15px "Segoe UI",system-ui,sans-serif;color:#fff0e2;text-shadow:0 0 8px #000}#liminal .lm-porte .avanti b{display:inline-block;color:#ff4a3a;margin-left:8px;animation:lmGiu 2.4s ease-in-out infinite}#liminal .lm-porte .avanti:hover{background:rgba(150,16,12,.7)}' +
    '@media (max-width:900px){#liminal .sala .tx,#liminal .sala:nth-child(even) .tx{left:22px;right:22px;top:auto;bottom:max(64px,calc(env(safe-area-inset-bottom,0px) + 52px));width:auto;transform:translateY(calc((1 - var(--v))*36px))}#liminal .sala h2{font-size:min(17.5vw,96px)}#liminal .sala p{margin-bottom:18px}#liminal .piantina{right:0}}' +
    '@media (max-height:560px) and (min-width:600px){#liminal .sala .tx,#liminal .sala:nth-child(even) .tx{bottom:auto;top:50%;transform:translateY(-50%);left:auto;right:7vw;width:46vw}#liminal .sala:nth-child(even) .tx{right:auto;left:5vw}#liminal .sala h2{font-size:min(8vw,19vh)}#liminal .sala p{font-size:14px;margin-bottom:12px}#liminal .sala a{padding:10px 22px}#liminal .piantina button{height:22px}}' +
    '@media (prefers-reduced-motion:reduce){#liminal .sala .tx{transition:none}}';
  var CSS2 = '' +
    '#liminal.scorre{display:block;overflow-x:hidden;overflow-y:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;text-align:center}' +
    '#liminal.scorre::-webkit-scrollbar{display:none}' +
    '#liminal.scorre::before,#liminal.scorre .grana{position:fixed}' +
    '#liminal .pagina{position:relative;z-index:2;--c:0;text-shadow:calc(var(--c)*3.5px) 0 rgba(255,0,40,.55),calc(var(--c)*-3.5px) 0 rgba(200,190,184,.45)}' +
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
    '#liminal section.buio{display:block;height:190vh;min-height:0;padding:0;pointer-events:none;background:linear-gradient(to bottom,rgba(0,0,0,0) 0,rgba(0,0,0,.85) 14%,#000 26%,#000 62%,rgba(0,0,0,.9) 74%,rgba(0,0,0,.55) 86%,rgba(0,0,0,0) 100%)}' +
    '@media (max-width:600px){#liminal section.buio{height:160vh}}' +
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
    '#liminal .lm-risali{position:fixed;right:16px;bottom:16px;z-index:44;display:flex;align-items:center;justify-content:center;width:30px;height:30px;padding:0;background:none;border:0;cursor:pointer;opacity:0;transform:translateY(12px);pointer-events:none;transition:opacity .35s,transform .35s,filter .2s;filter:drop-shadow(0 0 6px rgba(0,0,0,.9))}' +
    '#liminal .lm-risali.on{opacity:1;transform:none;pointer-events:auto}' +
    '#liminal .lm-risali:hover,#liminal .lm-risali:focus-visible{outline:none;transform:translateY(-4px);filter:drop-shadow(0 0 10px rgba(196,33,28,.8))}' +
    '#liminal .lm-risali svg{width:22px;height:22px;display:block}' +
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
  var TITOLO = document.title, dentro = null, salaLasciata = -1;
  /* #porte nell'indirizzo: si riapre liminal gia' sulle porte. «torna all'hub» invece torna all'occhio, in cima */
  var versoPorte = /[#&]porte\b/.test(location.hash);
  var DENTRO = { classico: 'sito.html', desktop: 'desktop/index.html?acceso' };
  function apriDentro(chi, storia, sezione) {
    if (dentro || !DENTRO[chi]) return;
    salaLasciata = -1; SALE.forEach(function (q, k) { if (sezione && q.s === sezione) salaLasciata = k; });
    Array.prototype.forEach.call(L.querySelectorAll('.lm-schermo.va'), function (el) { el.click(); });   // lo spot si ferma
    var box = document.createElement('div'); box.id = 'lm-dentro';
    box.style.cssText = 'position:fixed;inset:0;z-index:2147483100;background:#000;opacity:0;transition:opacity .45s';
    var fr = document.createElement('iframe');
    fr.src = BASE + DENTRO[chi] + (sezione ? '#' + sezione : '');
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
    versoPorte = false;   // si torna all'occhio, in cima alla pagina
    scegli(); scatto();
    // chi era entrato da una sala della mostra si ritrova li' davanti
    var sa = salaLasciata >= 0 && L.querySelectorAll('.sala')[salaLasciata];
    try { L.scrollTop = sa ? L.querySelector('.mostra').offsetTop + sa.offsetHeight * (salaLasciata + 0.42) : 0; } catch (e) { /* niente */ }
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
  if (giaAcceso) { scegli(); if (apri) apriDentro(apri, 'sostituisci'); consenso(); return; }
  if (apri) { try { history.replaceState(null, '', location.pathname); } catch (e) { /* niente */ } }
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
  corridoio(L, 0.45, 0.5);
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
    corridoio(L, 1, 0.5);
    var marca = document.createElement('div'); marca.className = 'marca'; marca.setAttribute('aria-hidden', 'true'); marca.innerHTML = 'liminal<i>.</i>exe'; L.appendChild(marca);
    var fatto = false;
    function entra() {
      if (fatto) return; fatto = true; removeEventListener('keydown', tasto);
      if (CORR) CORR.corri(1.2); marca.style.cssText = 'animation:none;opacity:0;transition:opacity .5s .7s';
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
      var st3 = document.createElement('style'); st3.id = 'lm-css3'; st3.textContent = CSS_PORTE + CSS_MOSTRA; document.head.appendChild(st3);
    }
    var co = '#bdb6aa', R = '#c4211c', B = '#e9e2d6';
    var ic = {
      errore: '<svg viewBox="0 0 48 48"><path d="M24 4L45 42H3z" fill="#2a0505" stroke="#ff2a1a" stroke-width="2.5"/><path d="M24 17v13" stroke="#ff3b2b" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="36" r="2.4" fill="#ff3b2b"/></svg>'
    };
    var PORTE = [
      { v: 'classico', n: 'Sito classico', d: 'chi sono, i lavori, la radio' },
      { v: 'gioco', n: 'Sito 2D', d: 'il gioco: il museo da attraversare a piedi' },
      { v: 'desktop', n: 'Sito desktop', d: 'Zona Larga: accesso ai file dell\'artista' },
      { v: 'tre', n: 'Sito 3D', d: 'il corridoio: ogni porta è una stanza' }
    ];
    function porta(p, k) {
      return '<button type="button" class="scelta" data-v="' + p.v + '"><span class="vano" aria-hidden="true"><canvas></canvas><span class="anta"><span class="cod">0' + (k + 1) + '</span></span></span>' +
        '<span class="luce" aria-hidden="true"></span><span class="nm"><b>' + p.n + '</b><span>' + p.d + '</span></span></button>';
    }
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
      /* 0 · le porte */
      '<div class="tratto"><div class="lm-corr-box"><div class="fermo"></div></div>' +
      '<section class="entra"><div class="lm-corr-box"><div class="fermo"></div></div>' +   /* niente piu' foto dietro l'occhio */
      '<div class="stato" aria-hidden="true"><span>liminal.exe · sessione <b>0333</b></span><span class="orolo">--:--</span><span>: </span></div>' +
      '<div class="lm-cima">' +
      '<div class="lm-schermo" role="button" tabindex="0" aria-label="guarda lo spot"><div class="lm-occhio-box"></div>' +
      '<video playsinline webkit-playsinline preload="metadata"></video></div>' +
      '<div class="giu lm-giu" aria-hidden="true">clicca dove vuoi per scegliere<b>\u2193</b></div>' +
      '</div>' +
      '<div class="lm-porte">' +
      '<p class="descr">' + DESCR + '<i>' + FIRMA + '</i></p><div class="sotto">non tutte le porte riportano qui</div>' +
      '<div class="scelte">' + PORTE.map(porta).join('') + '</div>' +
      '<button type="button" class="avanti">oppure cammina, il corridoio continua<b>\u2193</b></button>' +
      '</div>' +
      '</section>' +
      /* 1 · la mostra: le sezioni del sito, una sala per volta */
      '<div class="mostra">' + SALE.map(function (q, k) {
        return '<div class="sala"><div class="in"><div class="tx"><div class="k"><b>' + (k + 1) + '</b>' + q.k + '</div><h2>' + q.t.replace('&', '&amp;') + '</h2><p>' + q.d + '</p><a href="' + BASE + 'sito.html#' + q.s + '" data-s="' + q.s + '">Entra <i aria-hidden="true" style="font-style:normal">\u2192</i></a></div></div></div>';
      }).join('') + '</div></div>' +
      '<nav class="piantina" aria-label="le sale del corridoio">' + SALE.map(function (q, k) { return '<button type="button" data-k="' + k + '" aria-label="' + q.t + '"><span>' + q.t + '</span></button>'; }).join('') + '</nav>' +
      /* 4 · fra le porte e la storia: il buio. Nero pieno, sfumato sopra e sotto: la storia arriva dal nero, senza stacco */
      '<section class="buio" aria-hidden="true"></section>' +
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

    var tratto = L.querySelector('.tratto'), mostra = L.querySelector('.mostra'), sale = L.querySelectorAll('.sala'), piantina = L.querySelector('.piantina'), punti = piantina.querySelectorAll('button');
    var corrSopra = L.querySelector('section.entra .fermo'), corrSotto = tratto.querySelector('.fermo');
    corridoio(corrSopra, 1, 0.56); if (CORR) CORR.appendi(BASE);
    var PASSI = 7;   // quanti metri di corridoio per ogni sala
    /* dove sei nel corridoio, dato lo scorrimento; e lo schermo della sala in cui sei. In cima il corridoio sta dentro la
       pagina (cosi' si rimpicciolisce nel monitor dell'inferno); appena si scende passa dietro a tutto il tratto */
    function esplora(top, vh) {
      var posto = top > vh * 0.2 ? corrSotto : corrSopra; if (CORR && CORR.el.parentNode !== posto) posto.appendChild(CORR.el);
      var s0 = mostra.offsetTop, h = sale[0].offsetHeight, k = Math.floor((top - s0) / h), p = (top - s0) / h - k, stretto = innerWidth <= 900 && innerWidth < innerHeight;
      var fermo = stretto ? 2.75 : 1.85, a = PASSI - fermo, dentroM = k >= 0 && k < sale.length;
      function ease(x) { x = lim(x); return x * x * (3 - 2 * x); }
      var m = top / vh * 7;
      if (top >= s0) { var base = s0 / vh * 7; m = base + Math.min(k, sale.length) * PASSI; if (dentroM) m += p < 0.3 ? a * ease(p / 0.3) : p < 0.62 ? a + 0.12 * (p - 0.3) / 0.32 : a + 0.12 + (fermo - 0.12) * Math.pow((p - 0.62) / 0.38, 1.6); else m += (top - s0 - sale.length * h) / vh * 7; }
      if (CORR) {
        CORR.cammina(m); CORR.fuga(stretto && dentroM ? 0.4 : 0.56 - 0.12 * lim(top / vh));
        CORR.lato(stretto || !dentroM ? 0 : (k % 2 ? 0.1 : -0.1) * ease(p / 0.25) * (1 - ease((p - 0.62) / 0.3)));   // il corridoio si scansa e lascia il posto alle parole
        var n = k < 0 && top > s0 - vh * 0.6 ? 0 : k, z0 = s0 / vh * 7 + (n + 1) * PASSI;   // la prima si intravede gia' dalle porte
        if (n >= 0 && n < sale.length) CORR.quadro({ n: n, z: z0, x: stretto ? 0 : (n % 2 ? 0.62 : -0.62), y: stretto ? 0.42 : 0.12, l: 0.98, rotto: k < 0 ? 0 : lim((p - 0.66) / 0.3), a: k < 0 ? 0.7 * lim((top - s0 + vh * 0.6) / (vh * 0.6)) : n ? 0.15 + 0.85 * lim(p / 0.12) : 0.7 + 0.3 * lim(p / 0.12) });
        else CORR.quadro(null);
      }
      for (var i = 0; i < sale.length; i++) { var v = i === k ? Math.min(ease((p - 0.17) / 0.12), 1 - ease((p - 0.63) / 0.1)) : 0; if (sale[i].__v === v) continue; sale[i].__v = v; sale[i].style.setProperty('--v', v.toFixed(3)); sale[i].classList.toggle('su', v > 0.01); punti[i].classList.toggle('qui', i === k); }
      piantina.classList.toggle('on', top > s0 - vh * 0.3 && top < s0 + sale.length * h);
    }
    function vaiSala(k) { L.scrollTo({ top: mostra.offsetTop + sale[0].offsetHeight * (k + 0.42), behavior: calmo ? 'auto' : 'smooth' }); }
    Array.prototype.forEach.call(L.querySelectorAll('.lm-porte .scelta'), function (b) {
      if (!window.LiminalPorte) return;
      var d = window.LiminalPorte.dipingi(b.querySelector('canvas'), b.dataset.v), v = function () { if (!calmo) d.viva(true); b.classList.add('qui'); }, f = function () { d.viva(false); b.classList.remove('qui'); };
      b.addEventListener('pointerenter', v); b.addEventListener('focus', v); b.addEventListener('pointerleave', f); b.addEventListener('blur', f); b.addEventListener('viva', v);
    });
    var pagina = L.querySelector('.pagina');
    var rum = L.querySelector('canvas.rumore'), scie = L.querySelector('canvas.scie');
    var pops = L.querySelector('.pops');
    var cpu = L.querySelector('.cpu'), righeDiag = L.querySelectorAll('.term p');
    var corr = L.querySelector('.corr'), elTelai = L.querySelectorAll('.telaio'), scritta = L.querySelector('.scritta'), metri = L.querySelector('.metri b');
    var diag = L.querySelector('.diag'), entraSez = L.querySelector('section.entra');
    var pupilla = L.querySelector('.logo.grande .lm-pupilla'), occhio = L.querySelector('.logo.grande .lm-occhio');
    var titoloOrig = document.title;
    var piccolo = matchMedia('(max-width:600px)').matches;
    var touch = matchMedia('(pointer:coarse)').matches;
    var inferno = null, storia = null;

    /* ---- la scelta: le porte vere aprono, le finte si murano ---- */
    L.addEventListener('click', function (e) {
      var b = e.target.closest('.scelta');
      if (b) {
        cadi(b); return;
      }
      var a = e.target.closest('.sala a'); if (a) { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); attraversa(a.dataset.s); return; }
      if (e.target.closest('.avanti')) { vaiSala(0); return; }
      var pu = e.target.closest('.piantina button'); if (pu) { vaiSala(+pu.dataset.k); return; }
      // un clic in un punto qualsiasi (non sull'occhio, non su un tasto): si scende alle porte
      if (e.fuoriOcchio || !e.target.closest('button,a,input,.pop,.lm-schermo,.inf-suono,.crollo')) allePorte();
    });
    /* ci si cade dentro: la porta si spalanca, la pagina le va incontro, buio, e sei di la' */
    var cadendo = false;
    // dalla mostra: di corsa dentro lo schermo, e di la' c'e' quella sezione del sito
    function attraversa(s) {
      if (cadendo) return; if (calmo) { vai('classico', s); return; }
      cadendo = true; var velo = document.createElement('div'); velo.style.cssText = 'position:fixed;inset:0;z-index:48;background:#000;opacity:0;transition:opacity .3s .35s;pointer-events:none'; L.appendChild(velo); void velo.offsetWidth;
      if (CORR) CORR.corri(0.9); velo.style.opacity = '1'; setTimeout(function () { vai('classico', s); }, 680); setTimeout(function () { cadendo = false; velo.remove(); }, 1700);
    }
    function cadi(b) {
      if (cadendo) return; var v = b.dataset.v, lp = L.querySelector('.lm-porte'), va = b.querySelector('.vano');
      if (calmo || !va) { vai(v); return; }
      cadendo = true; var r = va.getBoundingClientRect(), q = lp.getBoundingClientRect(), velo = document.createElement('div');
      lp.style.setProperty('--px', (r.left + r.width / 2 - q.left) + 'px'); lp.style.setProperty('--py', (r.top + r.height * 0.5 - q.top) + 'px');
      b.dispatchEvent(new Event('viva')); b.classList.add('presa'); if (CORR) CORR.corri(1);
      velo.style.cssText = 'position:fixed;inset:0;z-index:48;background:#000;opacity:0;transition:opacity .3s .52s;pointer-events:none'; L.appendChild(velo);
      setTimeout(function () { lp.classList.add('cade'); velo.style.opacity = '1'; }, 130);
      setTimeout(function () { vai(v); }, 960);
      // chi torna indietro (o chiude il sito classico e il desktop, che si aprono qui sopra) ritrova le porte chiuse
      setTimeout(function () { cadendo = false; lp.classList.remove('cade'); b.classList.remove('presa'); velo.remove(); }, 1900);
    }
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
    if (versoPorte) {
      versoPorte = false;
      try { if (location.hash) history.replaceState(history.state, '', location.pathname + location.search); } catch (er) { /* niente */ }
      setTimeout(function () { allePorte(true); }, 60);
    }
    function vai(v, sezione) {
      if (inferno) inferno.ferma();
      if (storia) storia.ferma();
      try { sessionStorage.setItem(CHIAVE, '1'); } catch (er) { /* niente */ }
      document.title = titoloOrig;
      if (v === 'gioco') { location.href = BASE + 'museo.html'; return; }
      if (v === 'tre') { location.href = BASE + 'radio-kaoss.html?stanza=corridoio'; return; }
      // il sito classico e il desktop: si aprono qui sopra, senza cambiare pagina (la musica continua)
      apriDentro(v === 'desktop' ? 'desktop' : 'classico', 'nuova', sezione);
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
      var buioSez = L.querySelector('section.buio'), ini = Math.max(vh * 0.35, tratto.offsetHeight + (buioSez ? buioSez.offsetHeight * 0.6 : 0) - vh * 0.65);   // il guasto comincia oltre le porte
      C = lim((top - ini) / Math.max(1, max - ini) + cicli * 0.12);
      // la 10 (il bambino e il sole) si guarda pulita: il guasto si placa, e torna dopo
      var s10 = L.querySelector('section.st[data-n="10"]');
      var in10 = s10 && top > s10.offsetTop - vh * 0.5 && top < s10.offsetTop + s10.offsetHeight - vh * 1.1;
      if (in10) C = Math.min(C, 0.1);
      L.classList.toggle('lm-dipinto', !!in10);   // la 10 e' dipinta: niente righe del monitor sopra
      if (inferno) inferno.scorri(top, C);
esplora(top, vh);   // scendere e' camminare nel corridoio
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
      metri.textContent = Math.round(14 + Math.pow(pc, 2.4) * 9000).toLocaleString('it-IT');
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
      var p = L.querySelector('.lm-porte .scelta'); if (p && !touch) setTimeout(function () { try { p.focus({ preventScroll: true }); } catch (er) { /* niente */ } }, 50);
    }
    risali.addEventListener('click', function (e) { e.stopPropagation(); tornaPorte(); });
    function mostraRisali() { risali.classList.toggle('on', L.contains(corr) && !L.querySelector('.crollo') && L.scrollTop > dovePorte() + L.clientHeight * 1.2); }
    L.addEventListener('scroll', mostraRisali, { passive: true }); mostraRisali();
    addEventListener('keydown', function (e) {
      if (!L.contains(corr) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Home' && L.scrollTop > dovePorte() + 8) { e.preventDefault(); tornaPorte(); }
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
      var p = L.querySelector('.scelta'); if (p && !touch) p.focus({ preventScroll: true });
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

    /* ---- L'INCHIOSTRO DI CODICE: pochi fili neri, lenti, da dietro lo schermo fino in fondo alla pagina ---- */
    inchiostro(entraSez, L.querySelector('.lm-schermo'));

    /* ---- l'inferno dietro lo schermo (liminal/inferno.js): la camera si allontana e il
       monitor e' su un banco, in una cattedrale di server che brucia. Inquadratura ferma:
       niente 3D, niente giroscopio. Si carica dopo, a parte ---- */
    if (!calmo) {
      var si = document.createElement('script'); si.src = BASE + 'liminal/inferno.js?v=20';
      si.onload = function () {
        if (!window.LiminalInferno || !document.body.contains(L)) return;
        inferno = LiminalInferno.avvia({ L: L, sezione: L.querySelector('section.entra'), base: BASE, daCapo: function () { daCapo(); } });
        if (inferno) inferno.scorri(L.scrollTop, C);
      };
      // prima chi scrive (liminal/codice.js), poi l'inferno: se non arriva, l'inferno parte lo stesso, disegnato
      var sc = document.createElement('script'); sc.src = BASE + 'liminal/codice.js?v=3';
      sc.onload = sc.onerror = function () { document.head.appendChild(si); };
      document.head.appendChild(sc);
    }

    /* ---- la storia di codice (liminal/storia.js): le bozze 05-09 riscritte coi caratteri,
       guaste quanto il resto della pagina. Si carica dopo, a parte ---- */
    var ss = document.createElement('script'); ss.src = BASE + 'liminal/storia.js?v=35';
    ss.onload = function () {
      if (!window.LiminalStoria || !document.body.contains(L)) return;
      storia = LiminalStoria.avvia({ L: L, sezioni: L.querySelectorAll('section.st'), guasto: function () { return C; }, giri: function () { return cicli; }, calmo: calmo });
    };
    document.head.appendChild(ss);
  }

  /* ============================================================
     L'INCHIOSTRO DI CODICE. Una cosa piccola, quasi non si vede:
     da sotto l'occhio (non dall'occhio: dal buio appena sotto) scendono pochi fili sottili di codice nero, lenti, fino
     in fondo alla pagina. Ogni filo e' una colonna di simboli neri
     con appena un orlo grigio, come inchiostro: dentro il codice
     scorre piano. In fondo alla pagina il codice si raccoglie in una
     sagoma impiccata, piccola e nera anche lei, che cala con uno
     strattone e dondola. Dopo un po' il filo si svuota dall'alto e la
     sagoma si sfalda; poi ne scende un altro. Sta dietro a tutto: lo schermo lo
     copre, le scritte e le porte ci stanno sopra.
     ============================================================ */
  function inchiostro(sez, scr) {
    if (!sez || !scr || calmo) return;
    var cv = document.createElement('canvas');
    cv.className = 'lm-inchiostro'; cv.setAttribute('aria-hidden', 'true');
    sez.insertBefore(cv, sez.firstChild);
    var x = cv.getContext('2d');
    var W = 0, H = 0, dpr = 1, fili = [], nati = 0;
    var FONT = 'Consolas,"Lucida Console","Courier New",monospace';
    var GLIFI = '0100110101101010011101ABCDEF0123456789<>/\\|=+*#%{}[]:;$&';
    var vY0 = 0, vY1 = 1e9, T = 0;
    var tel = !matchMedia('(pointer:fine)').matches || innerWidth < 700;
    var MAXV = tel ? 3 : 6;   // pochi: e' un dettaglio, non una pioggia
    function caso(n) { var v = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); }
    function glifo(n) { return GLIFI.charAt(Math.floor(caso(n) * GLIFI.length)); }
    function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    // ogni simbolo si scrive una volta in un francobollo (nero, con l'orlo grigio) e poi si stampa
    var SPR = {}, sprDpr = 0, nSPR = 0;
    function francobollo(ch, fs, orlo) {
      var key = orlo + '|' + fs + ch, s = SPR[key], k = dpr;
      if (!s) {
        if (++nSPR > 3000) { SPR = {}; nSPR = 0; }
        var w = Math.ceil(fs * 0.8 * k) + 4, h = Math.ceil(fs * 1.25 * k) + 4;
        var c = document.createElement('canvas'); c.width = w; c.height = h;
        var g = c.getContext('2d');
        g.font = '700 ' + (fs * k).toFixed(2) + 'px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineJoin = 'round'; g.lineWidth = 1.6 * k; g.strokeStyle = orlo; g.strokeText(ch, w / 2, h / 2);
        g.fillStyle = '#000'; g.fillText(ch, w / 2, h / 2);
        s = SPR[key] = { c: c, w: w / k, h: h / k };
      }
      return s;
    }
    function misura() {
      var w = sez.offsetWidth, h = sez.offsetHeight;
      if (w === W && h === H) return;
      W = w; H = h;
      dpr = Math.min(window.devicePixelRatio || 1, W * H > 1500000 ? 1.25 : 1.75);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (dpr !== sprDpr) { SPR = {}; nSPR = 0; sprDpr = dpr; }
    }
    // dove sta lo schermo dentro la sezione, in misure di pagina
    function dove(el) {
      var l = 0, t = 0;
      while (el && el !== sez) { l += el.offsetLeft; t += el.offsetTop; el = el.offsetParent; }
      return el === sez ? { x: l, y: t } : null;
    }
    /* l'occhio, in misure di pagina: il centro, le due mezze larghezze della mandorla, il bordo di sotto
       (le stesse misure di liminal/bocca.js, la bocca piccola: A = min(52% della larghezza, 60% dell'altezza)) */
    function occhioGeo() {
      var p = dove(scr); if (!p) return null;
      var w = scr.offsetWidth, h = scr.offsetHeight, A = Math.min(w * 0.52, h * 0.6);
      return { cx: p.x + w / 2, cy: p.y + h * 0.56, a: 0.9 * A * 0.93, b: 0.42 * A, giu: p.y + h * 0.56 + 0.56 * A, A: A };
    }
    var OX = 0, OY = 0;   // quanto ondeggia adesso l'occhio, appeso
    function nasci() {
      if (scr.classList.contains('grande')) return;
      var G = occhioGeo(); if (!G) return;
      var bordo = G.giu + 6;
      // da sotto l'occhio (non dall'occhio): un punto vicino al centro della mandorla, i fili si aprono un poco a ventaglio
      var u = (nati * 0.618034 + 0.21) % 1; nati++;
      var bx = G.cx + OX + (u - 0.5) * G.a * 0.55 + (Math.random() - 0.5) * 8;
      var fs = Math.round((tel ? 6 + Math.random() * 2 : 7 + Math.random() * 3) * 2) / 2;
      var sc = tel ? 0.38 + Math.random() * 0.12 : 0.45 + Math.random() * 0.2;   // le sagome: piccole (alte 40-75 px)
      fili.push({
        bx: bx, bordo: bordo, top: bordo, y: bordo,
        fine: H - 14 - (18 + 112) * sc - Math.random() * 30,     // fino in fondo alla pagina: sotto, appesa, la sagoma
        sc: sc, img: null, secca: 0, sfalda: 0,
        slope: (u - 0.5) * 0.1 + (Math.random() - 0.5) * 0.03,   // quasi dritti, appena a ventaglio
        amp: 1 + Math.random() * 3, freq: 0.003 + Math.random() * 0.004, ph: Math.random() * 6.28,
        v: 14 + Math.random() * 12,                               // lenti
        fs: fs, passo: fs * 1.1, vel: 1.2 + Math.random() * 1.6, seme: Math.random() * 1000,
        fase: 0, sosta: 0
      });
    }
    function xDi(f, y) { var d = Math.max(0, y - f.bordo); return f.bx + d * f.slope + Math.sin(d * f.freq + f.ph) * f.amp * Math.min(1, d / 200); }

    // il filo: una colonna di simboli neri dalla coda alla punta; ai due capi sfuma
    function disegnaFilo(f) {
      var a = Math.max(f.top, vY0 - 20), b = Math.min(f.y, vY1 + 20);
      if (b <= a) return;
      var passo = f.passo, flusso = Math.floor(T * f.vel);
      var k0 = Math.ceil((a - f.bordo) / passo), k1 = Math.floor((b - f.bordo) / passo);
      for (var k = k0; k <= k1; k++) {
        var yy = f.bordo + k * passo, n = k - flusso;
        var dPunta = (f.y - yy) / passo, dCoda = (yy - f.top) / passo;
        var al = cl(dPunta / 3) * cl(dCoda / 10) * (0.7 + 0.3 * Math.sin(T * 0.8 + k * 0.5 + f.ph));
        if (al <= 0.02) continue;
        var orlo = dPunta < 1.5 ? 'rgba(120,112,106,.75)' : 'rgba(78,72,68,.6)';   // la punta ha l'orlo un filo piu' chiaro
        var s = francobollo(glifo(f.seme * 1.3 + n * 2.71), f.fs, orlo);
        x.globalAlpha = al;
        x.drawImage(s.c, xDi(f, yy) - s.w / 2, yy - s.h / 2, s.w, s.h);
      }
    }

    /* ---- LA SAGOMA: un impiccato disegnato una volta sola in una maschera, poi letto a caselle.
       Ogni casella piena diventa un simbolo; quelle sul contorno si accendono di piu'.
       Unita': l'origine e' in cima al cappio, y in giu'; e' alta ~110 ---- */
    var SAG = null, CEL = 3.2, CEL2 = 2.2;   // la casella di dentro, e quella piu' fitta del contorno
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
    /* la sagoma di un filo, scritta una volta sola in un suo foglio: nera, il codice dentro appena
       grigio, il contorno di simboli neri con l'orlo grigio (come i fili). La si stampa piccola */
    function scriviSagoma(f) {
      var S = sagoma(), pr = Math.max(1.5, dpr) * 1.6, i, e, sp;
      f.img = document.createElement('canvas');
      f.img.width = Math.ceil(S.LW * pr); f.img.height = Math.ceil(S.LH * pr);
      var c = f.img.getContext('2d');
      c.fillStyle = '#000';
      for (i = 0; i < S.celle.length; i++) { e = S.celle[i]; c.fillRect((e.x - S.X0 - CEL * 0.55) * pr, (e.y - S.Y0 - CEL * 0.55) * pr, CEL * 1.1 * pr, CEL * 1.1 * pr); }
      c.font = '700 ' + (CEL * 1.1 * pr).toFixed(1) + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (i = 0; i < S.celle.length; i++) {   // dentro: il codice, appena si vede
        e = S.celle[i]; c.globalAlpha = 0.35 + e.h * 0.35; c.fillStyle = '#26221f';
        c.fillText(glifo(f.seme * 3.7 + i * 1.91), (e.x - S.X0) * pr, (e.y - S.Y0) * pr);
      }
      c.globalAlpha = 1; c.font = '700 ' + (CEL2 * 1.3 * pr).toFixed(1) + 'px ' + FONT; c.lineJoin = 'round'; c.lineWidth = Math.max(1, pr * 0.9);
      for (i = 0; i < S.orlo.length; i++) {    // il contorno: e' lui che disegna la figura
        e = S.orlo[i]; var X = (e.x - S.X0) * pr, Y = (e.y - S.Y0) * pr, ch = glifo(f.seme * 5.3 + i * 2.37);
        c.globalAlpha = Math.min(1, e.c) * (0.6 + 0.4 * e.h2);
        c.strokeStyle = e.destra && e.h < 0.25 ? 'rgba(110,40,38,.8)' : 'rgba(92,86,80,.75)'; c.strokeText(ch, X, Y);
        c.fillStyle = '#000'; c.fillText(ch, X, Y);
      }
      c.globalAlpha = 1;
    }
    // LA SAGOMA IMPICCATA in fondo al filo: arriva il filo, lei cala con uno strattone e dondola; alla fine si sfalda
    function impiccata(f) {
      var S = sagoma(), s = f.sc, t = f.secca;
      if (!f.img) scriviSagoma(f);
      var tira = 1 - Math.pow(1 - cl(t / 0.9), 3);
      var rimb = t > 0.9 ? Math.sin((t - 0.9) * 10) * Math.exp(-(t - 0.9) * 2.4) * 3 * s : 0;
      var corda = (8 + 10 * s) * tira + rimb;
      var ang = Math.sin(T * 1.1 + f.ph) * 0.06 + Math.sin(T * 0.37 + f.ph * 2) * 0.03 + Math.sin(t * 2.4) * Math.exp(-t * 0.5) * 0.16;
      var giro = 0.8 + 0.2 * Math.cos(T * 0.45 + f.ph);
      var al = cl(t / 1.2) * (1 - f.sfalda);
      if (al <= 0) return;
      x.save();
      x.translate(xDi(f, f.y), f.y); x.rotate(ang);
      var passo = f.passo, nc = Math.floor(corda / passo);   // la corda: il filo che continua
      for (var k = 1; k <= nc; k++) { var sp = francobollo(glifo(f.seme + (k - Math.floor(T * f.vel)) * 2.71), f.fs, 'rgba(78,72,68,.6)'); x.globalAlpha = al * 0.8; x.drawImage(sp.c, -sp.w / 2, k * passo - sp.h / 2, sp.w, sp.h); }
      x.translate(0, corda); x.scale(giro, 1);
      x.globalAlpha = al;
      x.drawImage(f.img, S.X0 * s, S.Y0 * s, S.LW * s, S.LH * s);
      x.restore();
      x.globalAlpha = 1;
    }

    /* ---- I FILI CHE TENGONO SU L'OCCHIO: come un virus attaccato al buio. Dal bordo della mandorla
       partono radici nere con l'orlo grigio (come l'inchiostro), si allungano fino ai bordi e si
       ramificano; vicino all'occhio, peli corti e storti. Ogni tanto una goccia rossa corre lungo
       un filo verso l'occhio. L'occhio ci pende in mezzo e ondeggia appena ---- */
    var RETE = null, reteChiave = '';
    function semi(s) { return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
    function aBordo(px, py, dx, dy, R) {   // da (px,py) lungo (dx,dy) fino al rettangolo R
      var t = 1e9;
      if (dx > 1e-4) t = Math.min(t, (R.x1 - px) / dx); else if (dx < -1e-4) t = Math.min(t, (R.x0 - px) / dx);
      if (dy > 1e-4) t = Math.min(t, (R.y1 - py) / dy); else if (dy < -1e-4) t = Math.min(t, (R.y0 - py) / dy);
      return { x: px + dx * t, y: py + dy * t, L: t };
    }
    function bez(f, t, out) {
      var m = 1 - t, a = m * m * m, b = 3 * m * m * t, c = 3 * m * t * t, d = t * t * t;
      out.x = a * f.p[0] + b * f.p[2] + c * f.p[4] + d * f.p[6];
      out.y = a * f.p[1] + b * f.p[3] + c * f.p[5] + d * f.p[7];
      return out;
    }
    function filo(x0, y0, x1, y1, w0, w1, r, piega) {
      var dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      var o1 = (r() - 0.5) * L * piega, o2 = (r() - 0.5) * L * piega, sag = L * 0.05;
      return {
        p: [x0, y0, x0 + dx * 0.33 + nx * o1, y0 + dy * 0.33 + ny * o1 + sag, x0 + dx * 0.66 + nx * o2, y0 + dy * 0.66 + ny * o2 + sag, x1, y1],
        nx: nx, ny: ny, w0: w0, w1: w1, L: L, ph: r() * 6.28, n: Math.max(6, Math.min(30, Math.round(L / 26)))
      };
    }
    function costruisciRete(G) {
      var r = semi(4417), sc = tel ? 0.75 : 1, vh = innerHeight;
      var R = { x0: 0, x1: W, y0: 0, y1: Math.min(H, G.cy + vh * 0.5) };   // fino ai bordi del primo schermo: di li' l'inferno li continua
      var radici = [], rami = [], peli = [], n = tel ? 10 : 16;
      for (var k = 0; k < n; k++) {
        var phi = (k + 0.5) / n * Math.PI * 2 - Math.PI / 2 + (r() - 0.5) * 0.3;
        var sb = Math.sin(phi);
        if (sb > 0.82 && r() < 0.8) continue;   // sotto, al centro, i fili quasi non ci sono: di li' cola l'inchiostro
        var ax = G.cx + Math.cos(phi) * G.a, ay = G.cy + sb * G.b * (sb < 0 ? 1.02 : 0.98);
        var dx = Math.cos(phi) + (r() - 0.5) * 0.5, dy = sb * 0.85 - 0.3 + (r() - 0.5) * 0.4;   // tirano un po' in su: lo tengono appeso
        var dl = Math.hypot(dx, dy); dx /= dl; dy /= dl;
        var E = aBordo(ax, ay, dx, dy, R);
        var f = filo(ax, ay, E.x, E.y, (3.4 + r() * 1.6) * sc, 0.7 * sc, r, 0.32);
        f.va = 0.09 + r() * 0.08; f.vp = r() * 3;   // la goccia rossa
        radici.push(f);
        // i rami: si staccano a meta' strada e vanno a prendersi un altro pezzo di bordo
        var nr = 1 + Math.floor(r() * 3);
        for (var j = 0; j < nr; j++) {
          var t0 = 0.3 + r() * 0.5, P = bez(f, t0, {}), q = (r() < 0.5 ? -1 : 1) * (0.35 + r() * 0.6);
          var bx = dx * Math.cos(q) - dy * Math.sin(q), by = dx * Math.sin(q) + dy * Math.cos(q);
          var E2 = aBordo(P.x, P.y, bx, by, R);
          var w0 = (f.w0 + (f.w1 - f.w0) * t0) * 0.75;
          var g = filo(P.x, P.y, E2.x, E2.y, w0, 0.5 * sc, r, 0.4); g.da = f; g.t0 = t0;
          rami.push(g);
          // e qualche rametto piu' piccolo
          if (r() < 0.45) {
            var t1 = 0.35 + r() * 0.4, P2 = bez(g, t1, {}), q2 = (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.7);
            var cx2 = bx * Math.cos(q2) - by * Math.sin(q2), cy2 = bx * Math.sin(q2) + by * Math.cos(q2);
            var lun = Math.min(aBordo(P2.x, P2.y, cx2, cy2, R).L, 40 + r() * 140);
            var h2 = filo(P2.x, P2.y, P2.x + cx2 * lun, P2.y + cy2 * lun, w0 * 0.6, 0.3 * sc, r, 0.5); h2.da = g; h2.t0 = t1; h2.libero = true;
            rami.push(h2);
          }
        }
      }
      // i peli: corti, storti, tutto intorno alla mandorla (anche sotto)
      var np = tel ? 26 : 44;
      for (k = 0; k < np; k++) {
        var ph2 = r() * Math.PI * 2, s2 = Math.sin(ph2);
        var px = G.cx + Math.cos(ph2) * G.a * 0.97, py = G.cy + s2 * G.b * 0.97;
        var d2x = Math.cos(ph2) + (r() - 0.5) * 1.2, d2y = s2 + (r() - 0.5) * 1.2, l2 = (8 + r() * 26) * sc, d2 = Math.hypot(d2x, d2y) || 1;
        var pe = filo(px, py, px + d2x / d2 * l2, py + d2y / d2 * l2, 1.1 * sc, 0.25 * sc, r, 0.9); pe.pelo = true;
        peli.push(pe);
      }
      // i capi sul bordo, con la direzione: liminal/inferno.js li prolunga nella cattedrale
      var capi = [];
      radici.concat(rami).forEach(function (f) {
        if (f.libero) return;
        var ex = f.p[6], ey = f.p[7], dx = ex - f.p[4], dy = ey - f.p[5], dl = Math.hypot(dx, dy) || 1;
        // solo quelli che escono dal primo schermo (sul telefono i fili di sotto finiscono a mezz'aria, dietro le porte)
        var fuori = ex < 1 || ex > W - 1 || ey < 1 || (Math.abs(ey - R.y1) < 1 && Math.abs(R.y1 - vh) < 40);
        if (fuori) capi.push({ x: ex, y: ey, dx: dx / dl, dy: dy / dl, w: f.w1, ph: f.ph });
      });
      return { radici: radici, rami: rami, peli: peli, capi: capi };
    }
    var Pt = { x: 0, y: 0 }, Pp = { x: 0, y: 0 };
    // quanto l'attacco di un filo segue l'occhio (1 = attaccato all'occhio), e di quanto il filo da cui nasce si e' spostato li'
    function pesoAttacco(f) { return f.pelo ? 1 : f.da ? pesoAttacco(f.da) * (1 - f.t0) : 1; }
    function spinta(f, t, out) {   // lo spostamento di un punto del filo: l'occhio che ondeggia, e il filo che respira
      var pa = pesoAttacco(f), peso = f.pelo ? 1 : pa * (1 - t);
      var sw = Math.sin(T * 0.7 + f.ph) * (f.pelo ? 1.5 : 4) * Math.sin(t * Math.PI);
      out.x = OX * peso + f.nx * sw; out.y = OY * peso + f.ny * sw;
      if (f.da && !f.pelo) { var q = {}; spinta(f.da, f.t0, q); out.x += q.x * (1 - t) - OX * pa * (1 - t); out.y += q.y * (1 - t) - OY * pa * (1 - t); }
      return out;
    }
    var Sp = { x: 0, y: 0 };
    // un filo disegnato a tratti: piu' spesso dalla parte dell'occhio
    function tratti(f, orlo, nucleo) {
      var n = f.pelo ? 5 : f.n;
      for (var k = 0; k <= n; k++) {
        var t = k / n;
        bez(f, t, Pt); spinta(f, t, Sp); Pt.x += Sp.x; Pt.y += Sp.y;
        if (k) {
          var w = f.w0 + (f.w1 - f.w0) * t;
          x.beginPath(); x.moveTo(Pp.x, Pp.y); x.lineTo(Pt.x, Pt.y);
          if (orlo) { x.lineWidth = w + 1.6; x.strokeStyle = orlo; } else { x.lineWidth = w; x.strokeStyle = nucleo; }
          x.stroke();
        }
        Pp.x = Pt.x; Pp.y = Pt.y;
      }
    }
    function disegnaRete(G) {
      var chiave = W + 'x' + H + '|' + Math.round(G.cx) + ',' + Math.round(G.cy) + ',' + Math.round(G.A);
      if (chiave !== reteChiave) { RETE = costruisciRete(G); reteChiave = chiave; }
      var tutti = RETE.rami.concat(RETE.radici), i, f;   // niente peli intorno alla mandorla: sembravano ciglia
      x.globalAlpha = 1; x.lineCap = 'round';
      for (i = 0; i < tutti.length; i++) tratti(tutti[i], 'rgba(128,116,108,.62)', null);   // prima l'orlo grigio di tutti...
      for (i = 0; i < tutti.length; i++) tratti(tutti[i], null, '#040203');             // ...poi il nero
      // i nodi, dove un ramo si stacca
      for (i = 0; i < RETE.rami.length; i++) {
        f = RETE.rami[i]; var rr = f.w0 * 0.9 + 0.8; spinta(f, 0, Sp);
        x.beginPath(); x.arc(f.p[0] + Sp.x, f.p[1] + Sp.y, rr + 0.8, 0, 6.283); x.fillStyle = 'rgba(128,116,108,.62)'; x.fill();
        x.beginPath(); x.arc(f.p[0] + Sp.x, f.p[1] + Sp.y, rr, 0, 6.283); x.fillStyle = '#040203'; x.fill();
      }
      // le gocce rosse: dal bordo verso l'occhio, lungo le radici
      for (i = 0; i < RETE.radici.length; i++) {
        f = RETE.radici[i];
        var c = (T * f.va + f.vp) % 2.2; if (c > 1) continue;
        var t = 1 - c; bez(f, t, Pt); spinta(f, t, Sp);
        var gx = Pt.x + Sp.x, gy = Pt.y + Sp.y;
        var al = Math.sin(c * Math.PI);
        x.globalAlpha = al * 0.35; x.fillStyle = '#c4211c';
        x.beginPath(); x.arc(gx, gy, 5, 0, 6.283); x.fill();
        x.globalAlpha = al * 0.9; x.fillStyle = '#ff3b2b';
        x.beginPath(); x.arc(gx, gy, 1.6, 0, 6.283); x.fill();
      }
      x.globalAlpha = 1;
    }

    window.LiminalFili = function () { return null; };   // niente fili da prolungare
    var prima = 0, prossima = 0;
    function giro(ora) {
      if (!document.body.contains(sez)) return;
      requestAnimationFrame(giro);
      if (prima && ora - prima < 33) return;                 // trenta volte al secondo bastano
      var dt = Math.min(0.07, (ora - (prima || ora)) / 1000); prima = ora;
      if (document.hidden) return;
      var vis = sez.getBoundingClientRect(); if (vis.bottom < 0 || vis.top > innerHeight) return;   // fuori vista: si ferma
      misura();
      if (!W || !H) return;
      vY0 = -vis.top; vY1 = vY0 + innerHeight; T = ora / 1000;
      // ogni tanto ne scende uno nuovo
      if (ora > prossima) {
        prossima = ora + 2200 + Math.random() * 3800;
        if (fili.length < MAXV) nasci();
      }
      for (var i = fili.length - 1; i >= 0; i--) {
        var f = fili[i];
        if (f.fase === 0) {
          // scende piano; ogni tanto si ferma un attimo, come l'inchiostro che trova un ostacolo
          if (f.sosta > 0) f.sosta -= dt; else { f.y += f.v * dt; if (Math.random() < dt * 0.08) f.sosta = 0.6 + Math.random() * 1.4; }
          if (f.y >= f.fine) { f.y = f.fine; f.fase = 1; f.secca = 0; }   // in fondo: il codice si raccoglie nella sagoma
        } else {
          f.secca += dt;
          if (f.secca > 30) f.top += f.v * 1.4 * dt;           // dopo un po' il filo si svuota dall'alto...
          if (f.top >= f.y) f.sfalda = cl(f.sfalda + dt / 4);  // ...e la sagoma si sfalda
          if (f.sfalda >= 1) { fili.splice(i, 1); continue; }
        }
      }
      // si ridisegna solo la fascia che si vede (fuori non si disegna: quando ci si arriva si pulisce)
      x.globalAlpha = 1;
      x.clearRect(0, Math.max(0, vY0 - 30), W, innerHeight + 60);
      // l'occhio appeso: ondeggia appena, e i fili lo seguono
      var G = occhioGeo();
      if (G && !scr.classList.contains('grande')) {
        OX = Math.sin(T * 0.53) * 3 + Math.sin(T * 1.31) * 1.2; OY = Math.sin(T * 0.79 + 1) * 4;
        scr.style.transform = 'translate(' + OX.toFixed(2) + 'px,' + OY.toFixed(2) + 'px) rotate(' + (Math.sin(T * 0.41) * 0.5).toFixed(3) + 'deg)';
        // niente fili: l'occhio sta da solo nel buio, scendono solo le lacrime
      }
      for (i = 0; i < fili.length; i++) {
        disegnaFilo(fili[i]);
        if (fili[i].fase === 1 && fili[i].y < vY1 + 20 && fili[i].y > vY0 - 120) impiccata(fili[i]);
      }
      x.globalAlpha = 1;
    }
    misura();
    prossima = performance.now() + 1500;
    requestAnimationFrame(giro);
  }

  function schermo(el, dopo) {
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
        '#liminal .lm-cima .lm-schermo,#liminal .lm-cima .lm-posto{width:min(1080px,84vw,calc((100vh - 140px) * 1.3333));margin:0 auto}' +
        '#liminal .lm-porte{min-height:100vh;min-height:100svh;justify-content:center;padding:48px 22px;box-sizing:border-box;flex:none}' +
        '#liminal .lm-giu{display:block}' +
        '}' +
        /* l'inchiostro di codice: dietro a tutto, anche allo schermo (che lo copre: esce dal suo bordo di sotto) */
        '#liminal canvas.lm-inchiostro{position:absolute;left:0;top:0;z-index:0;pointer-events:none}' +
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
    v.src = BASE + 'liminal/presentazione.mp4?v=2';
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
      e.stopPropagation(); premi();
    });
    el.addEventListener('pointermove', function (e) { el.classList.toggle('su-occhio', sullOcchio(e)); }, { passive: true });
    el.addEventListener('pointerleave', function () { el.classList.remove('su-occhio'); });
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); premi(); } });
    // se si esce (sito classico o desktop), lo spot si ferma
    document.addEventListener('visibilitychange', function () { if (document.hidden && va) ferma(); });
    return { occhio: function () { return va ? null : occhio; } };
  }

})();
