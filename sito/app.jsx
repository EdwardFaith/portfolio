/* IL SITO CLASSICO — il codice React (JSX).
   Non lo legge il browser: lo traduce tools/build-sito.mjs in sito/app.js.
   Dopo ogni modifica:  node tools/build-sito.mjs */

        const { useState, useEffect, useRef } = React;

        // ── Subconscio disintegration ──────────────────────────────
        // Se si torna indietro dal Subconscio (cache del browser), la pagina
        // ricompare com'era a metà effetto: invisibile e con il segno sopra.
        // Qui la si rimette a posto.
        function restoreFromSubconscious() {
            document.querySelectorAll('.subc-punto-overlay, .subc-fragment').forEach(el => el.remove());
            const root = document.getElementById('root');
            if (root) { root.style.filter = ''; root.style.opacity = '1'; }
        }
        window.addEventListener('pageshow', restoreFromSubconscious);

        function triggerSubconsciousEffect(callback) {
            // Phase 1: fragment the page
            const body = document.body;
            const W = window.innerWidth, H = window.innerHeight;
            const FRAGS = 180;

            // Create white pixel fragments
            for (let i = 0; i < FRAGS; i++) {
                const el = document.createElement('div');
                el.className = 'subc-fragment';
                const x0 = Math.random() * W;
                const y0 = Math.random() * H;
                const size = 2 + Math.random() * 6;
                el.style.cssText = `
                    left: ${x0}px; top: ${y0}px;
                    width: ${size}px; height: ${size}px;
                    --tx: ${(Math.random() - 0.5) * W * 0.8}px;
                    --ty: ${(Math.random() - 0.5) * H * 0.8}px;
                    --tr: ${(Math.random() - 0.5) * 720}deg;
                    --ts: ${0.1 + Math.random() * 0.5};
                    --dur: ${0.6 + Math.random() * 1.0}s;
                    animation-delay: ${Math.random() * 0.3}s;
                `;
                body.appendChild(el);
                setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 1500);
            }

            // Glitch the root element
            const root = document.getElementById('root');
            if (root) {
                root.style.transition = 'filter 0.3s, opacity 0.5s';
                root.style.filter = 'invert(1) hue-rotate(180deg) blur(2px)';
                root.style.opacity = '0';
            }

            // After animation → navigate
            setTimeout(() => {
                if (callback) callback();
                setTimeout(() => {
                    if (root) { root.style.filter = ''; root.style.opacity = '1'; }
                }, 400);
            }, 900);
        }

        // Icons components
        const Icons = {
            Home: (props) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>,
            Youtube: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" /><path d="m10 15 5-3-5-3z" /></svg>,
            Mail: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="16" x="2" y="4" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></svg>,
            Instagram: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" x2="17.51" y1="6.5" y2="6.5" /></svg>,
            Gamepad: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="6" x2="10" y1="12" y2="12" /><line x1="8" x2="8" y1="10" y2="14" /><line x1="15" x2="15.01" y1="13" y2="13" /><line x1="18" x2="18.01" y1="11" y2="11" /><rect width="20" height="12" x="2" y="6" rx="2" /></svg>,
            Play: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3" /></svg>,
            Menu: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" x2="20" y1="12" y2="12" /><line x1="4" x2="20" y1="6" y2="6" /><line x1="4" x2="20" y1="18" y2="18" /></svg>,
            X: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>,
            Radio: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="2" /><path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14" /></svg>,
            ArrowRight: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>,
            BookOpen: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" /></svg>,
            Feather: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z" /><line x1="16" x2="2" y1="8" y2="22" /><line x1="17.5" x2="9" y1="15" y2="15" /></svg>,
            Music: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg>,
            Film: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="2.18" ry="2.18" /><line x1="7" x2="7" y1="2" y2="22" /><line x1="17" x2="17" y1="2" y2="22" /><line x1="2" x2="22" y1="12" y2="12" /><line x1="2" x2="7" y1="7" y2="7" /><line x1="2" x2="7" y1="17" y2="17" /><line x1="17" x2="22" y1="17" y2="17" /><line x1="17" x2="22" y1="7" y2="7" /></svg>,
            Users: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>,
            Monitor: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>,
            Camera: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>,
            Code: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></svg>,
            Eye: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></svg>,
            Mic2: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 8-9.04 9.06a2.82 2.82 0 1 0 3.98 3.98l9.06-9.06" /><path d="m12 8 9.04 9.06a2.82 2.82 0 1 1-3.98 3.98l-9.06-9.06" /><line x1="12" x2="12" y1="8" y2="3" /><line x1="8" x2="8" y1="21" y2="17" /><line x1="16" x2="16" y1="21" y2="17" /><line x1="15" x2="15" y1="13" y2="13" /><line x1="9" x2="9" y1="13" y2="13" /></svg>,
            PenTool: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 19 7-7 3 3-7 7-3-3z" /><path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" /><path d="m2 2 7.586 7.586" /><circle cx="11" cy="11" r="2" /></svg>,
            User: () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>,
            Pause: (props) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" /></svg>,
            Square: (props) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><rect x="3" y="3" width="18" height="18" rx="2" ry="2" /></svg>
        };

        const VideoPlaceholder = ({ label, extraClass = "", url, videoId, inLavorazione = false }) => {
            const [isPlaying, setIsPlaying] = useState(false);
            const [isVisible, setIsVisible] = useState(false);
            const containerRef = React.useRef(null);

            useEffect(() => {
                const observer = new IntersectionObserver(([entry]) => {
                    if (entry.isIntersecting) {
                        setIsVisible(true);
                        observer.disconnect();
                    }
                }, { rootMargin: '200px' });

                if (containerRef.current) observer.observe(containerRef.current);
                return () => observer.disconnect();
            }, []);

            // Construct YouTube thumbnail URL if videoId is present
            const thumbnailUrl = videoId
                ? `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
                : null;

            if (videoId && isPlaying) {
                return (
                    <div ref={containerRef} className={`relative bg-neutral-900 border border-neutral-800 w-full h-full ${extraClass}`}>
                        <iframe
                            width="100%"
                            height="100%"
                            src={`https://www.youtube.com/embed/${videoId}?autoplay=1&enablejsapi=1`}
                            title="YouTube video player"
                            frameBorder="0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            loading="lazy"
                            className="absolute inset-0"
                        ></iframe>
                    </div>
                );
            }

            const Tag = url && !videoId ? 'a' : 'div';
            const props = url && !videoId ? { href: url, target: "_blank", rel: "noopener noreferrer" } : {};
            const handleClick = () => {
                if (videoId) setIsPlaying(true);
            };

            return (
                <Tag
                    {...props}
                    ref={containerRef}
                    onClick={handleClick}
                    className={`relative bg-neutral-900 border border-neutral-800 flex items-center justify-center group ${videoId ? 'cursor-pointer hover:border-red-600/50' : 'cursor-default'} overflow-hidden ${extraClass}`}
                >
                    <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-all z-10"></div>
                    {/* Dark atmospheric textured background */}
                    <div className="absolute inset-0 bg-gradient-to-br from-neutral-950 via-neutral-900 to-red-950/30 opacity-90 flex items-center justify-center">
                        <div className="w-full h-full opacity-15 bg-[radial-gradient(#ef4444_1px,transparent_1px)] [background-size:16px_16px]"></div>
                    </div>
                    {/* Dynamic Thumbnail */}
                    {thumbnailUrl && (
                        <div
                            className="absolute inset-0 bg-cover bg-center opacity-70 group-hover:scale-[1.02] transition-transform duration-700"
                            style={isVisible ? { backgroundImage: `url('${thumbnailUrl}')` } : {}}
                        ></div>
                    )}

                    <div className="z-20 text-center px-4">
                        <div className={`w-14 h-14 md:w-16 md:h-16 rounded-full border-2 ${videoId ? 'border-white group-hover:bg-white group-hover:text-black shadow-[0_0_15px_rgba(255,255,255,0.2)]' : 'border-neutral-700 text-neutral-500'} flex items-center justify-center mx-auto mb-3 transition-all backdrop-blur-sm bg-black/40`}>
                            {videoId ? <Icons.Play /> : <Icons.Film className="w-6 h-6 text-red-500/80 animate-pulse" />}
                        </div>
                        <div className="flex flex-col items-center gap-1.5">
                            <span className="text-xs font-bold uppercase tracking-widest text-white border border-white/20 px-2.5 py-1 bg-black/60 backdrop-blur-md">
                                {label}
                            </span>
                            {(inLavorazione && !videoId) && (
                                <span className="text-[10px] font-mono uppercase tracking-widest text-red-400 bg-red-950/70 border border-red-900/50 px-2 py-0.5 rounded">
                                    In lavorazione
                                </span>
                            )}
                        </div>
                    </div>
                </Tag>
            );
        };

        /* tornare a liminal.exe: se il sito e' aperto dentro liminal si chiude, altrimenti si va alla pagina iniziale */
        const tornaLiminal = () => {
            try { if (window.parent !== window && window.parent.LiminalDentro) { window.parent.LiminalDentro.chiudi(); return; } } catch (e) { }
            window.location.href = 'index.html';
        };

        /* ── IL TEATRO D'OMBRE MECCANICO ────────────────────────────────
           Le stesse cose della disco del museo (museo/disco.js), portate sul
           sito classico: le sagome nere senza faccia, con l'alone rosso, che
           camminano sui bordi e ogni tanto si fermano e aprono gli occhi; gli
           occhi rossi nel muro che si aprono e si richiudono; le braccia nere
           che scendono dal bordo delle sezioni; e ogni tanto il momento in cui
           tutto si ferma e GUARDANO (sito/teatro.js mette .guardano su <html>).
           Intorno, la macchina di scena: cavi, carrucole, una gabbia con un
           occhio dentro per contrappeso, la manovella che allarga le sezioni.
           Non toccano i testi: stanno sui bordi e nei vuoti. Lo stile e' in
           sito/teatro.css, quello che si muove con lo scroll in sito/teatro.js.
           Tutto aria-hidden e senza clic, tranne la manovella e «risali». */
        const pathIngranaggio = (r, denti, dente) => {
            const s = Math.PI * 2 / denti;
            let d = '';
            for (let i = 0; i < denti; i++) {
                const a = i * s;
                [[r, a], [r + dente, a + s * .12], [r + dente, a + s * .4], [r, a + s * .52]].forEach(([rr, aa], j) => {
                    d += (i || j ? 'L' : 'M') + (Math.cos(aa) * rr).toFixed(2) + ' ' + (Math.sin(aa) * rr).toFixed(2);
                });
            }
            return d + 'Z';
        };
        const Ingranaggio = ({ r = 10, denti = 8, dente = 2.4, spin = 0.25, className = '', style }) => {
            const v = r + dente + 2;
            return (
                <span className={`ingr ${className}`} style={style} aria-hidden="true">
                    <svg viewBox={`${-v} ${-v} ${v * 2} ${v * 2}`}>
                        <g data-spin={spin}>
                            <path className="ingr-corpo" d={pathIngranaggio(r, denti, dente)} />
                            {[0, 1, 2].map((k) => {
                                const b = k / 3 * Math.PI * 2;
                                return <path key={k} className="ingr-raggio" d={`M0 0L${(Math.cos(b) * r * .8).toFixed(1)} ${(Math.sin(b) * r * .8).toFixed(1)}`} />;
                            })}
                            <circle className="ingr-mozzo" r={r * .3} />
                        </g>
                    </svg>
                </span>
            );
        };

        /* gli occhi: due fessure rosse, chiuse. Si aprono quando la sagoma
           ti guarda, ogni tanto da sole (.ogni-tanto), e tutte insieme
           quando guardano */
        const Occhi = ({ cx = 15, cy = 5.4, d = 1.6, r = 1.25, className = '', style }) => (
            <g className={`occhi ${className}`} style={style}>
                <ellipse cx={cx - d} cy={cy} rx={r} ry={r * .62} />
                <ellipse cx={cx + d} cy={cy} rx={r} ry={r * .62} />
            </g>
        );

        /* ── IL POPOLO DELLE OMBRE ──
           non un omino: un piccolo mondo. Sagome nere, alte, senza faccia, ognuna
           con la sua faccenda: chi passa con la valigia, chi saluta, chi porta a
           spasso la lumaca, il signore col cilindro, la coppia mano nella mano,
           chi legge il giornale, chi dorme sul bordo, l'uomo senza testa, chi
           trascina un sacco, la carrozzina, i ragni, il coniglio, il pinguino.
           A volte, quando due si incontrano, uno si mangia l'altro (lo decide
           sito/teatro.js: ogni testa ha una bocca nascosta). E la scena di
           quello grande che mangia quello piccolo. (I carri armati li manda sito/teatro.js, ogni tanto.) Tutte, se ti avvicini, si fermano e ti guardano.
           Disegnate in un riquadro alto 52 (i piedi a y=50), larghe quanto serve */
        /* ogni testa ha una bocca che non si vede: si apre solo quando mangia qualcuno */
        const Testa = ({ cx = 15, cy = 5.6, china }) => (
            <g className={`testa${china ? ' china' : ''}`}><ellipse cx={cx} cy={cy} rx="3.5" ry="4.6" /><Occhi cx={cx} cy={cy - .2} />
                <g className="fauce"><g className="fauce-dentro">
                    <ellipse className="gola-f" cx={cx + .4} cy={cy + 2} rx="2.5" ry="2.1" />
                    <path className="denti-f" d={`M${cx - 1.8} ${cy + 1}l.6 1l.6 -1l.6 1l.6 -1l.6 1l.6 -1M${cx - 1.6} ${cy + 3.2}l.6 -.9l.6 .9l.6 -.9l.6 .9l.6 -.9`} />
                </g></g>
            </g>
        );
        /* e ogni busto una pancia che si gonfia, dopo */
        const Busto = () => (<><path className="busto" d="M15 10V31" /><path className="spalle" d="M11.5 13.2H18.5" /><ellipse className="pancia-g" cx="16.6" cy="22.4" rx="4.2" ry="5" /></>);
        const Gamba = ({ k }) => <g className={`gb g${k}`}><path className="gamba" d="M15 31V50" /></g>;
        const BraccioOscilla = ({ k }) => <g className={`br b${k}`}><path className="braccio" d="M15 13V33" /></g>;
        /* il viandante qualunque */
        const Cammina = () => (<><BraccioOscilla k={2} /><Gamba k={2} /><Busto /><Testa /><Gamba k={1} /><BraccioOscilla k={1} /></>);
        const POPOLO = {
            /* passa col cappello e la valigia, di fretta, come chi perde un treno */
            valigia: {
                w: 30, v: 16, disegno: () => (<>
                    <BraccioOscilla k={2} /><Gamba k={2} /><Busto /><Testa />
                    <path className="cappello" d="M10.6 2.3H19.4" /><rect className="cappello" x="12.3" y="-1.9" width="5.4" height="4" rx="1" />
                    <Gamba k={1} />
                    <path className="braccio" d="M15 13L17.4 31.5" />
                    <g className="valigia">
                        <path className="manico" d="M15.6 34V32.2H19.2V34" />
                        <rect x="12.4" y="33.8" width="10" height="8" rx="1.2" />
                        <path className="cinghia" d="M12.4 37.6H22.4" />
                    </g>
                </>)
            },
            /* ferma, di fronte, saluta. Saluta te */
            saluta: {
                w: 30, fermo: true, disegno: () => (<>
                    <path className="gamba" d="M15 31L13 50" /><path className="gamba" d="M15 31L17 50" />
                    <Busto /><Testa />
                    <path className="braccio" d="M15 13L12.6 33" />
                    <g className="saluto"><path className="braccio" d="M15 13L21 3.6" /><circle cx="21.3" cy="2.9" r="1.4" /></g>
                </>)
            },
            /* il signore col cilindro e il bastone, che non ha nessuna fretta */
            cilindro: {
                w: 30, v: 11, disegno: () => (<>
                    <BraccioOscilla k={2} /><Gamba k={2} /><Busto /><Testa />
                    <path className="cappello" d="M10.4 1.7H19.6" strokeWidth="1.3" /><rect className="cappello" x="12" y="-5.6" width="6" height="7" rx=".4" />
                    <Gamba k={1} />
                    <path className="braccio" d="M15 13L19 29.5" />
                    <g className="bastone"><path d="M19 29.5L21.6 50" strokeWidth="1.1" /><path d="M19 29.5Q18.6 27.6 16.8 28.6" strokeWidth="1.1" /></g>
                </>)
            },
            /* la coppia, mano nella mano: lei col vestito, un po' piu' bassa */
            coppia: {
                w: 46, v: 9, disegno: () => (<>
                    <BraccioOscilla k={2} /><Gamba k={2} /><Busto /><Testa /><Gamba k={1} />
                    <path className="braccio" d="M15 13L23 31.4" />
                    <g transform="translate(16 2.5) scale(.95)">
                        <Gamba k={2} /><Gamba k={1} />
                        <path className="vestito" d="M15 10.5L20.2 33H9.8Z" />
                        <path className="spalle" d="M12 13.2H18" />
                        <path className="capelli" d="M11.6 5Q11 13 9.6 15.4L12.8 13.8Q15 9 18.4 5Z" />
                        <Testa />
                        <path className="braccio" d="M15 13L7.4 30.5" />
                        <BraccioOscilla k={1} />
                    </g>
                </>)
            },
            /* porta a spasso la lumaca. Al passo della lumaca */
            lumaca: {
                w: 62, v: 4, lento: true, disegno: () => (<>
                    <BraccioOscilla k={2} /><Gamba k={2} /><Busto /><Testa /><Gamba k={1} />
                    <path className="braccio" d="M15 13L20.2 30.6" />
                    <path className="guinzaglio" d="M20.4 30.8Q33 47.5 56.4 43.6" />
                    <g className="lumaca">
                        <path className="lumaca-corpo" d="M35.5 50Q35.6 47 40 46.8H53Q55.2 46.6 55.8 44.2L56.9 41.6Q58.6 40.4 59.2 42.2L58.4 47.4Q57.8 50 54.6 50Z" />
                        <circle cx="46" cy="41.8" r="6.2" />
                        <path className="spirale" d="M46 41.8m0 -1.2a1.2 1.2 0 1 1 -1.2 1.4a2.6 2.6 0 1 1 3.2 2.4a4.2 4.2 0 1 1 1.6 -6.6" />
                        <g className="antenne">
                            <path d="M57.4 41.8L58.4 36.4M58.6 42.2L61.4 37.6" strokeWidth=".8" fill="none" />
                            <circle className="occhio-lumaca" cx="58.5" cy="36" r=".85" /><circle className="occhio-lumaca" cx="61.7" cy="37.2" r=".85" />
                        </g>
                    </g>
                </>)
            },
            /* legge il giornale in piedi e non alza mai la testa. Quasi mai */
            lettore: {
                w: 30, fermo: true, disegno: () => (<>
                    <path className="gamba" d="M15 31L13.8 50" /><path className="gamba" d="M15 31L16.6 50" />
                    <Busto /><Testa china />
                    <path className="braccio" d="M15 13L17.4 22.4L20 19" /><path className="braccio" d="M15 13L19 22L22.6 18.6" />
                    <g className="giornale">
                        <path d="M18.4 12.4L24.4 11.6L25 21.6L19 22.6Z" />
                        <path className="pagina" d="M24.4 11.6L28.6 13.2L28.8 22.4L25 21.6Z" />
                        <path className="righe" d="M19.8 14.6L23.4 14.2M20 16.6L23.6 16.2M20.2 18.6L22.6 18.4" />
                    </g>
                </>)
            },
            /* dorme sdraiato sul bordo. Gli occhi si aprono lo stesso */
            dorme: {
                w: 52, fermo: true, disegno: () => (<>
                    <g className="respiro">
                        <path className="busto" d="M10.4 47.4H31" />
                        <path className="braccio" d="M13 46.4L21.6 43.6L26 46.6" />
                        <path className="gamba" d="M30.6 47.6L39 43.2L46.4 47.8" /><path className="gamba" d="M30.6 48L48.6 48.6" />
                    </g>
                    <g className="testa"><ellipse cx="6.4" cy="46" rx="4.6" ry="3.5" /><Occhi cx={5.8} cy={45.4} d={1.4} r={1} /></g>
                    <g className="zeta"><path d="M9 38H11.6L9 40.6H11.6" /><path d="M13 32.5H15L13 34.5H15" /></g>
                </>)
            },
            /* il coniglio nero, a balzi */
            coniglio: {
                w: 30, v: 20, disegno: () => (
                    <g className="salto">
                        <ellipse cx="13" cy="44.6" rx="6.6" ry="4.8" />
                        <circle cx="20.6" cy="39.6" r="3.3" />
                        <g className="orecchie"><path d="M19.4 37.4Q18.2 29.6 20.4 27.4Q22.2 30.4 21.4 37.2Z" /><path d="M21.6 37.4Q23 30 25.6 29.2Q26.2 32.4 23.2 37.8Z" /></g>
                        <circle cx="6.2" cy="43" r="1.9" />
                        <ellipse cx="14.6" cy="49.2" rx="4.2" ry="1.4" />
                        <path className="gamba" d="M18.6 46.4L19.4 49.8" strokeWidth="1.5" />
                        <Occhi cx={21.4} cy={39} d={.9} r={.75} />
                    </g>
                )
            },
            /* il pinguino, che non dovrebbe essere qui */
            pinguino: {
                w: 30, v: 7, disegno: () => (
                    <g className="ondeggia">
                        <ellipse cx="15" cy="38.6" rx="6.4" ry="10.6" />
                        <circle cx="15.6" cy="24.6" r="4.8" />
                        <path d="M19.8 24.4L23.4 25.6L19.8 26.8Z" />
                        <path className="pinna" d="M10 32Q6.4 39 8.6 43.4" strokeWidth="2.2" fill="none" />
                        <ellipse cx="13" cy="49.6" rx="2.6" ry="1" /><ellipse cx="18" cy="49.6" rx="2.6" ry="1" />
                        <Occhi cx={16.6} cy={23.6} d={1.3} r={.8} />
                    </g>
                )
            },
            /* l'uomo senza testa: la porta sotto il braccio, e la testa ogni tanto apre gli occhi */
            senzatesta: {
                w: 30, v: 10, disegno: () => (<>
                    <BraccioOscilla k={2} /><Gamba k={2} /><Busto /><path className="collo" d="M15 10V7.6" /><ellipse className="ferita" cx="15" cy="7.4" rx="1.5" ry=".55" />
                    <Gamba k={1} />
                    <path className="braccio" d="M15 13L18.6 26.4" />
                    <g className="testa-in-mano"><ellipse cx="20.8" cy="27.4" rx="3.5" ry="4.6" transform="rotate(-24 20.8 27.4)" />
                        <Occhi cx={21.4} cy={26.8} className="ogni-tanto" style={{ '--ciclo': '6.5s' }} /></g>
                </>)
            },
            /* trascina un sacco. Il sacco, ogni tanto, si muove */
            trascina: {
                w: 50, v: 6, lento: true, disegno: () => (<>
                    <g transform="translate(20 0) rotate(9 15 50)">
                        <BraccioOscilla k={2} /><Gamba k={2} /><Busto /><Testa /><Gamba k={1} />
                        <path className="braccio" d="M15 13L9 29" />
                    </g>
                    <path className="corda-sacco" d="M31.6 28.6Q24 41 16.4 44.6" />
                    <g className="sacco"><path d="M1 50Q-.4 45.6 4.6 44.4L15.6 43.2Q19 43.8 18.4 50Z" /><path className="legaccio" d="M15.4 43.4L16.6 50" /></g>
                </>)
            },
            /* spinge la carrozzina. Dentro, qualcosa apre gli occhi */
            carrozzina: {
                w: 48, v: 8, disegno: () => (<>
                    <BraccioOscilla k={2} /><Gamba k={2} /><Busto /><Testa /><Gamba k={1} />
                    <path className="braccio" d="M15 13L24 24.6" />
                    <g className="carrozza">
                        <path className="maniglia" d="M23.4 24L28.6 30.6" />
                        <path d="M27.4 30.4H45.4Q46 40.6 38.6 41.4H32.4Q27 40.4 27.4 30.4Z" />
                        <path d="M34.4 30.6Q34 22.4 45.6 23.4L45.4 30.6Z" />
                        <path className="maniglia" d="M31.6 41L30.6 45M41.4 41L42.4 45" />
                        <g className="ruota r1"><circle cx="30.6" cy="46.4" r="3.4" /><path d="M27.2 46.4H34M30.6 43V49.8" /></g>
                        <g className="ruota r2"><circle cx="42.4" cy="46.4" r="3.4" /><path d="M39 46.4H45.8M42.4 43V49.8" /></g>
                        <Occhi cx={38.6} cy={29} d={1.2} r={.85} className="ogni-tanto" style={{ '--ciclo': '9s', '--rit': '-3s' }} />
                    </g>
                </>)
            },
            /* sotto l'ombrello, anche se non piove */
            ombrello: {
                w: 30, v: 12, disegno: () => (<>
                    <BraccioOscilla k={2} /><Gamba k={2} /><Busto /><Testa /><Gamba k={1} />
                    <path className="braccio" d="M15 13L19.4 10.4" />
                    <g className="parasole">
                        <path className="asta" d="M19.6 13Q19.8 14.8 18.4 14.6M19.6 13V-7" />
                        <path d="M6.6 -4Q19.6 -15 32.6 -4Q29.4 -5.8 26.2 -4Q22.9 -5.8 19.6 -4Q16.3 -5.8 13 -4Q9.8 -5.8 6.6 -4Z" />
                    </g>
                </>)
            },
            /* il ragno, che corre sul bordo e si ferma di colpo */
            ragno: {
                w: 24, v: 26, disegno: () => (<>
                    <g className="zampe za">
                        <path d="M11.6 45Q7 37.6 2.4 50" /><path d="M13 45Q15.6 37 18.4 50" />
                    </g>
                    <g className="zampe zb">
                        <path d="M12 45Q9.4 37 5.8 50" /><path d="M13.4 45Q18.6 38 22.4 50" />
                    </g>
                    <ellipse cx="8.4" cy="43.6" rx="5.4" ry="4.4" />
                    <circle cx="14.6" cy="45" r="2.5" />
                    <Occhi cx={15.6} cy={44.2} d={.7} r={.5} />
                </>)
            },
            /* SCENA: quello grande mangia quello piccolo. Poi aspetta il prossimo */
            mangia: {
                w: 64, fermo: true, disegno: () => (<>
                    <g className="preda">
                        <g transform="translate(0 20.8) scale(.6)"><BraccioOscilla k={2} /><Gamba k={2} /><Busto /><Testa /><Gamba k={1} /><BraccioOscilla k={1} /></g>
                    </g>
                    <g className="divoratore">
                        <path className="gamba grossa" d="M47 29L44 50" /><path className="gamba grossa" d="M47 29L50.4 50" />
                        <path className="busto grosso" d="M47 3V30" />
                        <ellipse className="pancia" cx="44.2" cy="21" rx="4.6" ry="5" />
                        <path className="spalle" d="M42.6 6.6H51.4" />
                        <g className="artiglio"><path className="braccio" d="M46 6.4L37.4 22.4" /><path className="dita" d="M37.4 22.4L34.4 25.4M37.4 22.4L35.6 26.6M37.4 22.4L37.8 26.8" /></g>
                        <ellipse cx="47.4" cy="-3.6" rx="4.4" ry="5.4" />
                        <g className="mascella"><path d="M50 -1.4L41.6 -.6Q42.4 5 47.6 3.6Z" /></g>
                        <Occhi cx={45.6} cy={-4.6} d={1.5} r={1} className="sazio" />
                        <path className="braccio" d="M48 6.6L52.4 24" />
                    </g>
                </>)
            },
            cammina: { w: 30, v: 12, disegno: Cammina },
        };

        const Omino = ({ tipo = 'cammina', pos = .5, inquieto }) => {
            const t = POPOLO[tipo] || POPOLO.cammina;
            return (
                <span className={`omino t-${tipo}${t.lento ? ' lento' : ''}${inquieto ? ' inquieto' : ''}`}
                    data-v={t.v || 0} data-fermo={t.fermo ? 1 : undefined} data-pos={pos} style={{ width: Math.round(t.w * 45 / 52) }}>
                    <span className="omino-giro">
                        <svg className="sagoma" viewBox={`0 0 ${t.w} 52`}>{t.disegno()}</svg>
                    </span>
                </span>
            );
        };
        /* la corsia: il bordo dove passano. Chi sta fermo prende il suo posto */
        const Corsia = ({ cast = ['cammina'], salta, zona = '' }) => (
            <span className={`corsia ${zona}`} aria-hidden="true">
                {cast.map((tipo, i) => <Omino key={i} tipo={tipo} pos={(i + .5) / cast.length} inquieto={salta} />)}
            </span>
        );
        /* chi passa su quale soglia (in ordine, dall'alto della pagina) */
        const CAST_SOGLIE = [
            ['valigia', 'mangia', 'ragno', 'saluta'], ['cilindro', 'senzatesta', 'coniglio', 'lettore'], ['coppia', 'cammina', 'pinguino', 'ragno'],
            ['trascina', 'valigia', 'dorme', 'ombrello'], ['lettore', 'lumaca', 'mangia', 'ragno'], ['saluta', 'carrozzina', 'cilindro', 'senzatesta'],
            ['pinguino', 'cammina', 'coppia', 'ombrello'], ['dorme', 'lumaca', 'trascina', 'ragno'],
        ];

        /* una posizione "a caso" ma sempre la stessa, per ogni sezione */
        const aCaso = (n, k) => { const x = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };

        /* gli occhi nel muro: coppie rosse nel vuoto in cima alla sezione */
        const OcchiMuro = ({ n = 0 }) => (
            <span className="occhi-muro" aria-hidden="true">
                {[0, 1, 2].map((k) => {
                    const lato = k % 2 ? 'right' : 'left';
                    const st = {
                        [lato]: `${2 + aCaso(n, k) * 9}%`,
                        top: `${10 + aCaso(n, k + 5) * 30}px`,
                        '--ciclo': `${9 + aCaso(n, k + 9) * 14}s`,
                        '--rit': `${-aCaso(n, k + 13) * 20}s`,
                        transform: `scale(${.7 + aCaso(n, k + 2) * .7})`,
                    };
                    return (
                        <span key={k} className="occhio-muro" style={st}>
                            <svg viewBox="-12 -4 24 8"><g className="palpebre">
                                <ellipse cx="-5" rx="3.6" ry="1.7" /><ellipse cx="5" rx="3.6" ry="1.7" />
                                <ellipse className="pupilla" cx="-5" rx=".8" ry="1.5" /><ellipse className="pupilla" cx="5" rx=".8" ry="1.5" />
                            </g></svg>
                        </span>
                    );
                })}
            </span>
        );

        /* il braccio che scende dal bordo: nero, lungo, il gomito storto, la mano aperta */
        const Braccio = ({ n = 0 }) => {
            const st = { left: `${12 + aCaso(n, 21) * 70}%`, '--ciclo': `${19 + aCaso(n, 22) * 17}s`, '--rit': `${-aCaso(n, 23) * 30}s` };
            return (
                <span className="braccio-scatola" style={st} aria-hidden="true">
                    <svg className="braccio-nero" viewBox="0 0 40 100" preserveAspectRatio="xMidYMin meet">
                        <path d="M20 -4L24 46L17 78" fill="none" strokeWidth="5" />
                        <g transform="translate(17 80) rotate(8)">
                            <ellipse cx="0" cy="4" rx="4.6" ry="5.6" />
                            <path d="M-3 6L-6 15M-1 8L-2.5 18M1 8L1.5 19M3 7L5 16M4 3L8 7" fill="none" strokeWidth="1.5" />
                        </g>
                    </svg>
                </span>
            );
        };

        /* LA DISCESA (da liminal.exe): quando arrivi a una sezione, dall'alto scende un filo
           sottile di codice nero e in fondo al filo cala una marionetta nera, con uno strattone;
           dondola, ti guarda, poi il filo si svuota dall'alto e lei si sfalda. Solo CSS:
           sito/teatro.js le da' il via quando la sezione entra in vista */
        const GLIFI_D = '0100110101101010011101ABCDEF0123456789<>/|=+*#%{}[]:;$&';
        const DOVE_D = [14, 76, 32, 62, 20, 82, 44, 70, 26, 58];
        const Discesa = ({ n = 0 }) => {
            let codice = '';
            for (let i = 0; i < 18; i++) codice += GLIFI_D[(n * 7 + i * 13 + (i * i) % 5) % GLIFI_D.length];
            return (
                <div className="discesa" style={{ left: `${DOVE_D[n % DOVE_D.length]}%`, '--h': `${64 + (n % 3) * 14}px` }} aria-hidden="true">
                    <span className="discesa-filo"><span>{codice}{codice}</span></span>
                    <span className="discesa-sagoma"><svg viewBox="0 0 20 40"><g className="sagoma">
                        <ellipse cx="10" cy="4.4" rx="2.9" ry="3.6" />
                        <g className="discesa-occhi"><circle cx="8.9" cy="4.3" r=".55" /><circle cx="11.1" cy="4.3" r=".55" /></g>
                        <path className="busto" d="M10 8V22" />
                        <path className="braccio" d="M10 10L6.6 15.6L6 20.4M10 10L13.4 15.6L14 20.4" fill="none" />
                        <path className="gamba" d="M10 22L8.2 29.6L8.6 36.4M10 22L11.8 29.6L11.4 36.4" fill="none" />
                    </g></svg></span>
                </div>
            );
        };

        /* GLI INTERMEZZI: fra una sezione e l'altra, uno spazio lungo e buio dove scorrendo va avanti
           una scena di liminal.exe, fatta di caratteri (liminal/storia.js, caricato solo quando ti avvicini).
           In fila, dall'alto in basso, raccontano la storia intera: il ragno che risale, la sagoma che prende
           il coniglio, il volo, la tela, il giro che ricomincia, il bambino con le ali. Sono il tessuto che
           tiene insieme i pezzi del sito (sito/teatro.js le accende) */
        /* LA CODA: dopo l'ultima parte (i contatti), se scendi ancora arrivano tutte le altre scene di
           liminal.exe, dalla 11 alla 26, una dopo l'altra. Quando finiscono il nastro si riavvolge e si
           torna in cima al sito (sito/teatro.js): si scende per sempre */
        const CODA = ['11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22', '23', '24', '25', '26'];
        const Coda = () => (
            <div className="coda" aria-hidden="true">
                {CODA.map((n) => <Intermezzo key={n} n={n} />)}
                <div className="fine-nastro"></div>
            </div>
        );
        const Intermezzo = ({ n, sopra = '#000', sotto = '#000' }) => (
            <div className={`intermezzo${n === '10' ? ' lungo' : ''}`} data-n={n} aria-hidden="true"></div>
        );

        /* il filetto in cima alla sezione: un viandante, gli occhi nel muro, a volte un braccio */
        const Soglia = ({ n = 0, vuota = false }) => (
            <div className="soglia" aria-hidden="true">
                <Ingranaggio className="nodo a" />
                <Ingranaggio className="nodo b" spin={-0.25} />
                {!vuota && <Corsia cast={CAST_SOGLIE[(n + 7) % 8]} />}
                <OcchiMuro n={n} />
                {n % 2 === 0 && <Braccio n={n} />}
            </div>
        );

        /* la manovella: un giro e la sezione si allarga, le funi si tendono
           e le carrucole girano; un altro giro e si richiude */
        const Manovella = () => (
            <svg viewBox="0 0 30 30" aria-hidden="true">
                <circle cx="15" cy="15" r="12.5" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2.2" />
                <circle cx="15" cy="15" r="2.6" fill="currentColor" />
                <path d="M15 15V4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                <circle cx="15" cy="4.5" r="2.4" fill="currentColor" />
            </svg>
        );
        const Espandi = ({ id, chiuso, aperto, children }) => {
            const [open, setOpen] = useState(false);
            const [moto, setMoto] = useState(false);
            const tempo = useRef(0);
            const tasto = useRef(null);
            useEffect(() => () => clearTimeout(tempo.current), []);
            const gira = () => {
                const ora = !open;
                setOpen(ora);
                setMoto(true);
                clearTimeout(tempo.current);
                tempo.current = setTimeout(() => {
                    setMoto(false);
                    /* richiusa una sezione lunga, si torna alla manovella invece di restare nel vuoto */
                    const t = tasto.current;
                    if (!ora && t && t.getBoundingClientRect().top < 0) t.scrollIntoView({ block: 'center' });
                }, 1250);
            };
            return (
                <div className={`macchina${open ? ' aperta' : ' chiude'}${moto ? ' in-moto' : ''}`}>
                    <div className="manovella-fila">
                        <button ref={tasto} type="button" className="manovella" aria-expanded={open} aria-controls={id} onClick={gira}>
                            <Manovella /><span>{open ? aperto : chiuso}</span>
                        </button>
                    </div>
                    <div className="espandi" id={id} inert={open ? undefined : ''}>
                        <span className="fune s" aria-hidden="true"><Ingranaggio spin={0} /><i className="gancio"></i></span>
                        <span className="fune d" aria-hidden="true"><Ingranaggio spin={0} /><i className="gancio"></i></span>
                        <div className="espandi-dentro"><div className="espandi-trave">{children}</div></div>
                    </div>
                </div>
            );
        };

        /* ── i ragni: neri, visti dall'alto; scendono sul filo nel margine e risalgono ── */
        const RagnoSu = () => (
            <svg className="ragno-su" viewBox="-12 -12 24 24">
                <g className="zampe za"><path d="M-1.6 -2.2L-6 -6.4L-7.6 -10.4M-2 .8L-7.4 2.6L-10 6.4M2 -.8L7.4 -3L10.6 -4.6M1.6 2.2L5.6 6.4L7 10.8" /></g>
                <g className="zampe zb"><path d="M1.6 -2.2L6 -6.4L7.6 -10.4M2 .8L7.4 2.6L10 6.4M-2 -.8L-7.4 -3L-10.6 -4.6M-1.6 2.2L-5.6 6.4L-7 10.8" /></g>
                <ellipse cx="0" cy="-1.6" rx="2.4" ry="2.7" />
                <ellipse cx="0" cy="4.6" rx="3.7" ry="4.8" />
                <path className="clessidra" d="M-1 3.4H1L0 4.8L1 6.2H-1L0 4.8Z" />
                <Occhi cx={0} cy={-3.2} d={.9} r={.55} className="sempre" />
            </svg>
        );
        const RagnoFilo = ({ lato = 'destra', giu = 150, ciclo = 19, rit = 0, top = 0 }) => (
            <span className={`ragno-filo ${lato}`} style={{ '--giu': `${giu}px`, '--ciclo': `${ciclo}s`, '--rit': `${-rit}s`, top }} aria-hidden="true">
                <span className="filo-seta"></span>
                <span className="ragno-appeso"><RagnoSu /></span>
            </span>
        );

        /* ── Memorie del Cosmo: il corto sperimentale, proiettato. Prima la coda di pellicola
           che conta alla rovescia; un tocco e parte. Sotto, la platea: teste nere che guardano
           lo schermo. Una, ogni tanto, si gira ── */
        const LISTA_CORTO = 'PL2-jals9QfMgZeUaqvS8HNBBGHZIFJe6R';
        const Fila = ({ n, className }) => (
            <svg className={`platea ${className}`} viewBox={`0 0 ${n * 23 + 10} 44`} preserveAspectRatio="xMidYMax meet" aria-hidden="true">
                {Array.from({ length: n }, (_, i) => {
                    const x = 12 + i * 23 + aCaso(i, 3) * 6, y = 15 + aCaso(i, 4) * 5, k = .85 + aCaso(i, 5) * .3;
                    return (
                        <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(2)})`}>
                            <path d="M-12 32Q-11 14 0 12Q11 14 12 32Z" />
                            <ellipse cx="0" cy="3" rx="6" ry="7.6" />
                            {(i === 4 || i === n - 3) && <Occhi cx={0} cy={2.4} d={2.2} r={1.2} className="ogni-tanto" style={{ '--ciclo': i === 4 ? '12s' : '19s', '--rit': i === 4 ? '-5s' : '-13s' }} />}
                        </g>
                    );
                })}
            </svg>
        );
        const Platea = () => (<><Fila n={13} className="stretta" /><Fila n={26} className="larga" /></>);
        const CortoSperimentale = () => {
            const [acceso, setAcceso] = useState(false);
            return (
                <div className="proiezione">
                    <div className="mb-2">
                        <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-white bg-red-600 px-2 py-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-white inline-block"></span>
                            Corto sperimentale
                        </span>
                    </div>
                    <div className="schermo-corto hud relative aspect-video w-full">
                        {acceso ? (
                            <iframe className="absolute inset-0 w-full h-full" src={`https://www.youtube.com/embed/videoseries?list=${LISTA_CORTO}&autoplay=1`}
                                title="Memorie del Cosmo · corto sperimentale" frameBorder="0"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen></iframe>
                        ) : (
                            <button type="button" className="coda-pellicola absolute inset-0 w-full h-full" onClick={() => setAcceso(true)} aria-label="proietta il corto sperimentale di Memorie del Cosmo">
                                <span className="cerchi" aria-hidden="true"><i></i><i></i><b className="lancetta"></b>
                                    <span className="conta"><em>3</em><em>2</em><em>1</em></span></span>
                                <span className="croce" aria-hidden="true"></span>
                                <span className="proietta">▶ proietta</span>
                            </button>
                        )}
                    </div>
                    <Platea />
                </div>
            );
        };

        /* Radio KaOsS: l'antenna nera che trema, le onde rosse che escono */
        const Antenna = () => (
            <span className="antenna" aria-hidden="true">
                <svg viewBox="0 0 96 108">
                    <g className="stelo" fill="#030105" stroke="#030105" strokeLinecap="round">
                        <path d="M48 104V30" strokeWidth="3" />
                        <path d="M30 104L48 40L66 104" fill="none" strokeWidth="2.4" />
                        <path d="M36 80H60M40 66H56M44 52H52" fill="none" strokeWidth="1.8" />
                        <path d="M34 36H62" strokeWidth="2.4" />
                        <circle cx="48" cy="26" r="4.5" />
                    </g>
                    <circle className="lampeggio" cx="48" cy="26" r="1.6" />
                    <g>
                        <path className="onda" d="M30 14Q48 0 66 14" />
                        <path className="onda" d="M22 8Q48 -14 74 8" />
                        <path className="onda" d="M14 2Q48 -28 82 2" />
                    </g>
                </svg>
            </span>
        );

        /* Memorie del Cosmo: l'astrolabio rotto, la costellazione rossa, e in mezzo un occhio che si apre */
        const STELLE = [[-46, -52], [-20, -30], [10, -58], [40, -34], [58, -4], [30, 22], [-6, 40], [-52, 18], [-60, -14]];
        const Astrolabio = () => (
            <svg className="astrolabio" viewBox="-100 -100 200 200" aria-hidden="true">
                <g data-spin=".06">
                    <circle r="96" fill="none" stroke="currentColor" strokeWidth=".5" strokeDasharray="60 4 12 4" />
                    <circle r="70" fill="none" stroke="currentColor" strokeWidth=".5" strokeDasharray="1 4" />
                    <circle r="44" fill="none" stroke="currentColor" strokeWidth=".4" />
                    {Array.from({ length: 72 }, (_, i) => {
                        const a = i / 72 * Math.PI * 2, l = i % 6 ? 3 : 7;
                        return <path key={i} d={`M${Math.cos(a) * 92} ${Math.sin(a) * 92}L${Math.cos(a) * (92 - l)} ${Math.sin(a) * (92 - l)}`} stroke="currentColor" strokeWidth=".5" />;
                    })}
                    <path d="M-96 0H96M0-96V96" stroke="currentColor" strokeWidth=".3" />
                    <path d={STELLE.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join('')} fill="none" className="costellazione" />
                    {STELLE.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="1.5" className="stella" />)}
                </g>
                <g className="occhio-cosmo"><ellipse rx="13" ry="5" /><ellipse className="pupilla" rx="2.2" ry="4.4" /></g>
            </svg>
        );
        /* il terminale di B-E-P-E: righe prese dal concept, battute a macchina, ogni tanto si guastano */
        const RIGHE_TERMINALE = ['> ANNO 3013 "DOPO TIX"', '> PIANETA TX · EDWARD INDUSTRIES', '> B-E-P-E: RECUPERO FILE VIDEO CORROTTI...', '> MEMORIE DEL COSMO: DANNEGGIATE'];
        const GUASTI = '█▓▒░#@%&§¤';
        const Terminale = () => {
            const ref = useRef(null);
            useEffect(() => {
                const el = ref.current;
                if (!el) return;
                const riduci = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
                if (riduci) { el.textContent = RIGHE_TERMINALE.join('\n'); return; }
                let visto = false, riga = 0, car = 0, pausa = 0, fatte = [], daCapo = false;
                const io = new IntersectionObserver(([e]) => { visto = e.isIntersecting; });
                io.observe(el);
                const guasta = (t) => t.split('').map((c) => (c !== ' ' && c !== '\n' && Math.random() < .08 ? GUASTI[Math.floor(Math.random() * GUASTI.length)] : c)).join('');
                const testo = () => fatte.join('\n') + (fatte.length ? '\n' : '') + RIGHE_TERMINALE[riga].slice(0, car);
                const t = setInterval(() => {
                    if (!visto) return;
                    if (pausa > 0) { pausa--; el.textContent = Math.random() < .07 ? guasta(testo()) : testo(); return; }
                    if (daCapo) { fatte = []; daCapo = false; }
                    if (car < RIGHE_TERMINALE[riga].length) car++;
                    else {
                        fatte.push(RIGHE_TERMINALE[riga]); car = 0; riga++;
                        if (riga >= RIGHE_TERMINALE.length) { riga = 0; pausa = 60; daCapo = true; } else pausa = 8;
                    }
                    el.textContent = testo();
                }, 55);
                return () => { clearInterval(t); io.disconnect(); };
            }, []);
            return <div ref={ref} className="terminale" aria-hidden="true"></div>;
        };
        const Pendoli = () => (
            <div className="pendoli" aria-hidden="true">
                <span className="pendolo" style={{ left: '12%', height: 46, animationDelay: '-.4s' }}></span>
                <span className="pendolo grande" style={{ left: '22%', height: 70, animationDelay: '-1.8s' }}></span>
                <span className="sfera" style={{ left: '40%' }}>
                    <svg viewBox="-23 -23 46 46"><g data-spin=".2">
                        <ellipse rx="22" ry="7" fill="none" stroke="currentColor" strokeWidth=".8" transform="rotate(-24)" />
                        <circle r="9" fill="#030105" stroke="currentColor" strokeWidth=".8" />
                        <circle cx="20" cy="-8" r="2" className="stella" />
                    </g></svg>
                </span>
                <span className="pendolo" style={{ left: '66%', height: 38, animationDelay: '-2.6s' }}></span>
                <span className="pendolo grande" style={{ left: '78%', height: 58, animationDelay: '-.9s' }}></span>
                <span className="pendolo" style={{ left: '90%', height: 44, animationDelay: '-3.2s' }}></span>
            </div>
        );
        /* la scala appoggiata al titolo: la sagoma sale, si ferma, si gira a guardarti */
        const Scala = () => (
            <svg className="scala" viewBox="0 0 46 160" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
                <g stroke="#030105" strokeWidth="3" strokeLinecap="round" fill="none"><path d="M40 158L6 8M24 158L-6 18" /></g>
                <g stroke="#030105" strokeWidth="2" strokeLinecap="round"><path d="M18 134H35M13 110H29M8 86H24M3 62H18M-2 38H13" /></g>
                <g className="scalatore">
                    <g className="sagoma" transform="translate(9 92) scale(.74)">
                        <g className="testa"><ellipse cx="15" cy="5.6" rx="3.5" ry="4.6" /><Occhi className="ogni-tanto" style={{ '--ciclo': '13s' }} /></g>
                        <path className="busto" d="M15 10V31" />
                        <g className="br b1"><path className="braccio" d="M15 13L7 3" /></g>
                        <g className="gb g1"><path className="gamba" d="M15 31V50" /></g>
                        <g className="gb g2"><path className="gamba" d="M15 31V50" /></g>
                    </g>
                </g>
            </svg>
        );

        /* Visual & AI: la cinepresa d'epoca, due operatori senza faccia, il fascio freddo del proiettore */
        const Cinepresa = () => (
            <>
                <span className="fascio" aria-hidden="true"></span>
                <span className="cinepresa" aria-hidden="true">
                    <svg viewBox="0 0 230 120">
                        <g fill="#030105" stroke="#030105" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M96 120L118 80M140 120L128 80M120 120V82" fill="none" strokeWidth="3" />
                            <rect x="100" y="48" width="56" height="32" rx="3" />
                            <circle className="bobina" cx="114" cy="40" r="12" />
                            <circle className="bobina" cx="140" cy="38" r="10" />
                            <path d="M100 58L72 48V86L100 76Z" />
                            <path d="M66 54H72V82H66Z" />
                            <ellipse cx="180" cy="40" rx="5.5" ry="7.5" />
                            <path d="M180 48L181 90" strokeWidth="7" fill="none" />
                            <path d="M180 56L157 62" strokeWidth="3" fill="none" />
                            <path d="M181 90L175 120M181 90L188 120" strokeWidth="3.6" fill="none" />
                            <ellipse cx="30" cy="40" rx="5.5" ry="7.5" />
                            <path d="M30 48L31 90" strokeWidth="7" fill="none" />
                            <path d="M30 56L50 52" strokeWidth="3" fill="none" />
                            <path d="M31 90L25 120M31 90L38 120" strokeWidth="3.6" fill="none" />
                            <path d="M52 44L62 70L44 70Z" />
                        </g>
                        <Occhi cx={180} cy={39.5} d={2.2} r={1.3} className="ogni-tanto" style={{ '--ciclo': '17s', '--rit': '-6s' }} />
                        <Occhi cx={30} cy={39.5} d={2.2} r={1.3} className="ogni-tanto" style={{ '--ciclo': '23s', '--rit': '-15s' }} />
                    </svg>
                </span>
            </>
        );

        /* Codice: la leva che una sagoma tira, ogni tanto, e la spia rossa che si accende */
        const Leva = ({ left }) => (
            <span className="leva" style={{ left }} aria-hidden="true">
                <svg viewBox="0 0 70 56">
                    <path d="M8 54H36" stroke="#030105" strokeWidth="3" strokeLinecap="round" />
                    <rect x="14" y="46" width="16" height="8" fill="#030105" />
                    <circle className="spia" cx="22" cy="42" r="2.2" />
                    <g className="manico">
                        <path d="M22 48V18" stroke="#030105" strokeWidth="3" strokeLinecap="round" />
                        <circle cx="22" cy="16" r="4.5" fill="#030105" />
                    </g>
                    <g className="tira">
                        <g className="sagoma" transform="translate(36 3)">
                            <g className="testa"><ellipse cx="15" cy="5.6" rx="3.5" ry="4.6" /><Occhi className="ogni-tanto" style={{ '--ciclo': '10s' }} /></g>
                            <path className="busto" d="M15 10L16 31" />
                            <path className="braccio" d="M15 14L1 20" />
                            <path className="gamba" d="M16 31L11 51" />
                            <path className="gamba" d="M16 31L21 51" />
                        </g>
                    </g>
                </svg>
            </span>
        );

        /* Bio: la sagoma seduta sulla barretta rossa, gambe a penzoloni, che ti guarda;
           l'altra spinge la carrucola sopra la foto */
        const Seduto = () => (
            <svg className="ombra seduto" style={{ left: 18, top: -40, width: 34, height: 48 }} viewBox="0 0 34 46" aria-hidden="true">
                <g className="sagoma">
                    <g className="testa"><ellipse cx="15" cy="5.6" rx="3.5" ry="4.6" /><Occhi className="ogni-tanto" style={{ '--ciclo': '8s' }} /></g>
                    <path className="busto" d="M15 10V27" />
                    <path className="braccio" d="M15 13L22 26" />
                    <path className="gamba" d="M15 27H27" />
                    <g className="gambe-penzoloni"><path className="gamba" d="M27 27V44" /></g>
                </g>
            </svg>
        );
        const CarrucolaBio = () => (
            <span className="carrucola-bio" aria-hidden="true">
                <Ingranaggio r={14} spin={0.5} />
                <span className="corda"></span><span className="peso"></span>
                <svg className="ombra spinge" style={{ right: 40, top: -4, width: 30, height: 54 }} viewBox="0 0 30 52">
                    <g className="sagoma">
                        <ellipse cx="10" cy="7" rx="3.5" ry="4.6" />
                        <path className="busto" d="M11 11L16 31" />
                        <path className="braccio" d="M12 15L29 19" />
                        <path className="gamba" d="M16 31L8 50" />
                        <path className="gamba" d="M16 31L24 49" />
                    </g>
                </svg>
            </span>
        );

        /* il fondo: il contrappeso tocca terra, la sagoma con la lanterna rossa
           ti da' le spalle; quando arrivi in fondo, si gira. La risalita riavvolge il filo */
        const PalcoFine = () => {
            const [avvolge, setAvvolge] = useState(false);
            const risali = () => {
                const riduci = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
                setAvvolge(true);
                setTimeout(() => window.scrollTo({ top: 0, behavior: riduci ? 'auto' : 'smooth' }), riduci ? 0 : 500);
                setTimeout(() => setAvvolge(false), 2600);
            };
            return (
                <div className="palco-fine">
                    <span className="lanterna" aria-hidden="true">
                        <span className="alone"></span>
                        <svg viewBox="0 0 70 110">
                            <g className="sagoma" transform="translate(8 0) scale(2)">
                                <g className="testa"><ellipse cx="15" cy="5.6" rx="3.5" ry="4.6" /><Occhi className="al-fondo" /></g>
                                <path className="busto" d="M15 10V31" />
                                <path className="spalle" d="M11.5 13.2H18.5" />
                                <path className="braccio" d="M15 13L24 6" />
                                <path className="braccio" d="M15 13L13 34" />
                                <path className="gamba" d="M15 31L13 52" />
                                <path className="gamba" d="M15 31L17 52" />
                            </g>
                            <g transform="translate(57 0)">
                                <path d="M0 0V8" stroke="#030105" strokeWidth="1.2" />
                                <rect x="-5" y="8" width="10" height="14" rx="2" className="vetro" />
                                <rect x="-2" y="12" width="4" height="7" rx="1.5" className="fiamma" />
                            </g>
                        </svg>
                    </span>
                    <div className={`risalita${avvolge ? ' avvolge' : ''}`}>
                        <Ingranaggio r={14} spin={0.3} />
                        <button type="button" onClick={risali}>&uarr; risali</button>
                    </div>
                    <span className="terra" aria-hidden="true"></span>
                </div>
            );
        };

        const MobileBottomNav = ({ scrollToSection, activeSection }) => {
            const [isMenuOpen, setIsMenuOpen] = useState(false);

            const [nastro, setNastro] = useState('0:00:00');
            useEffect(() => {
                if (isMenuOpen) {
                    document.body.style.overflow = 'hidden';
                    /* il contatore del nastro: la pagina intera e' una cassetta da 47 minuti */
                    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
                    const t = Math.round(Math.min(1, window.scrollY / max) * 47 * 60);
                    setNastro(`0:${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`);
                    const esc = (e) => { if (e.key === 'Escape') setIsMenuOpen(false); };
                    window.addEventListener('keydown', esc);
                    return () => window.removeEventListener('keydown', esc);
                } else {
                    document.body.style.overflow = '';
                }
            }, [isMenuOpen]);

            const links = [
                { id: 'home', label: 'Home' },
                { id: 'lavori', label: 'Lavori' },
                { id: 'kaoss', label: 'Radio Kaoss' },
                { id: 'cosmo', label: 'Memorie del Cosmo' },
                { id: 'visual-ai', label: 'Visual & AI' },
                { id: 'interattivo', label: 'Codice' },
                { id: 'illustrations', label: 'Illustrazioni' },
                { id: 'materials', label: 'Materiali' },
                { id: 'portfolio', label: 'Zona Larga' },
                { id: 'bio', label: 'Bio' },
                { id: 'contact', label: 'Contatti' },
            ];

            const handleNav = (id) => {
                scrollToSection(id);
                setIsMenuOpen(false);
            };

            /* nello stesso ordine della pagina: la radio e' la prima sezione, e qui e' il primo tasto dopo Home */
            const navTabs = [
                { id: 'home', label: 'Home', icon: Icons.Home, action: () => scrollToSection('home') },
                { id: 'kaoss', label: 'Radio', icon: Icons.Music, action: () => scrollToSection('kaoss') },
                { id: 'cosmo', label: 'Opere', icon: Icons.Film, action: () => scrollToSection('cosmo') },
                { id: 'interattivo', label: 'Codice', icon: Icons.Gamepad, action: () => scrollToSection('interattivo') },
                { id: 'menu', label: 'Menu', icon: Icons.Menu, action: () => setIsMenuOpen(true) },
            ];

            return (
                <>
                    {/* IL MENU: il sipario. Scende tirato dalle funi, con l'orlo rosso che brilla;
                        dentro c'e' la scaletta dello spettacolo: le sezioni come numeri di scena,
                        scritte come i titoli del sito. Passi su una voce e una sagoma l'attraversa;
                        dove sei adesso, una sagoma ferma ti guarda. In alto il contatore del nastro
                        dice a che punto della pagina eri. Dietro, una ruota grande con un occhio */}
                    <div className={`sipario${isMenuOpen ? ' aperto' : ''}`} role="dialog" aria-modal="true" aria-label="menu" inert={isMenuOpen ? undefined : ''}>
                        <div className="sipario-scena" aria-hidden="true">
                            <span className="sipario-luce"></span>
                            <span className="sipario-ruota"><Ingranaggio r={60} denti={16} dente={8} spin={0} />
                                <span className="sipario-occhio"><svg viewBox="-12 -4 24 8"><g className="palpebre">
                                    <ellipse cx="0" rx="9" ry="3.2" /><ellipse className="pupilla" cx="0" rx="1.4" ry="2.9" />
                                </g></svg></span>
                            </span>
                            <span className="sipario-fune s"><i></i></span><span className="sipario-fune d"><i></i></span>
                            <RagnoFilo giu={220} ciclo={16} rit={2} />
                        </div>
                        <span className="sipario-orlo" aria-hidden="true"></span>

                        {/* in alto: si torna a liminal, il nastro che scorre, si chiude */}
                        <div className="sipario-testa">
                            <button onClick={tornaLiminal} className="liminal-pulsa font-bold text-xs uppercase tracking-[0.25em] text-red-600 active:scale-95">&larr; liminal.exe</button>
                            <span className="osd" aria-hidden="true"><b>▶</b> PLAY <span>{nastro}</span></span>
                            <button onClick={() => setIsMenuOpen(false)} aria-label="Chiudi menu" className="sipario-chiudi">
                                <Icons.X className="w-5 h-5" />
                            </button>
                        </div>

                        <nav className="scaletta">
                            {/* LIVE: in cima, e' la cosa che si cerca */}
                            <a href="RadioKaoSs/index.html" target="_blank" className="in-onda" style={{ '--i': 0 }}>
                                <span className="spia-onda" aria-hidden="true"><i></i><i></i><i></i></span>
                                <span className="in-onda-nome">Radio KaOsS Live</span>
                                <span className="in-onda-tag">Live</span>
                            </a>
                            {links.map((link, i) => {
                                const isActive = activeSection === link.id;
                                return (
                                    <button key={link.id} onClick={() => handleNav(link.id)} aria-current={isActive ? 'true' : undefined}
                                        className={`voce-scena${isActive ? ' qui' : ''}`} style={{ '--i': i + 1 }}>
                                        <span className="num">{String(i).padStart(2, '0')}</span>
                                        <span className="nome">{link.label}</span>
                                        <span className="passante" aria-hidden="true"><svg className="sagoma" viewBox="0 0 30 52"><Cammina /></svg></span>
                                        {isActive && <span className="testimone" aria-hidden="true"><svg className="sagoma" viewBox="0 0 30 52">
                                            <path className="gamba" d="M15 31L13.4 50" /><path className="gamba" d="M15 31L16.6 50" /><Busto />
                                            <path className="braccio" d="M15 13L13.2 33" /><path className="braccio" d="M15 13L16.8 33" />
                                            <g className="testa"><ellipse cx="15" cy="5.6" rx="3.5" ry="4.6" /><Occhi className="sempre" /></g>
                                        </svg></span>}
                                    </button>
                                );
                            })}
                        </nav>

                        <div className="sipario-piede">
                            <Corsia cast={['valigia', 'lumaca', 'senzatesta', 'ragno']} />
                            Emanuele Baccigalupi
                        </div>
                    </div>

                    {/* IL MENU, dal telefono: niente barra in basso. Una sfera sola, in alto a destra, che galleggia
                        e resta sempre li' mentre scorri; un tocco e si apre il menu con tutte le sezioni */}
                    <button
                        type="button"
                        onClick={() => setIsMenuOpen(true)}
                        aria-label="apri il menu"
                        className={`menu-sfera ${isMenuOpen ? 'via' : ''}`}
                    >
                        <Icons.Menu className="w-5 h-5" />
                        <span className="sfera-ragno" aria-hidden="true"><i></i><RagnoSu /></span>
                    </button>
                </>
            );
        };

        const Nav = ({ activeSection, scrollToSection }) => {
            const links = [
                { id: 'home', label: 'Home' },
                { id: 'kaoss', label: 'Radio Kaoss' },
                { id: 'cosmo', label: 'Memorie del Cosmo' },
                { id: 'visual-ai', label: 'Visual & AI' },
                { id: 'interattivo', label: 'Codice' },
                { id: 'illustrations', label: 'Illustrazioni' },
                { id: 'materials', label: 'Materiali' },
                { id: 'portfolio', label: 'Zona Larga' },
                { id: 'bio', label: 'Bio' },
                { id: 'contact', label: 'Contatti' },
            ];

            return (
                <nav className="hidden lg:block fixed w-full z-50 bg-black/90 backdrop-blur-sm border-b border-white/10">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="flex items-center justify-center h-20">
                            <div>
                                <div className="flex items-baseline space-x-6">
                                    {links.map((link) => (
                                        <button
                                            key={link.id}
                                            onClick={() => scrollToSection(link.id)}
                                            className={`text-xs font-bold tracking-widest uppercase transition-all duration-300 inline-flex items-center gap-1.5 ${activeSection === link.id
                                                ? 'text-white border-b-2 border-red-600'
                                                : 'text-neutral-500 hover:text-white'
                                                }`}
                                        >
                                            {link.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </nav>
            );
        };

        const HERO_VIDEOS = [
            "DSSlnXeicsQ", "TzRSjsjwbbY", "aSD5oB4C2k0", "7Nyp5zsjTrs",
            "yHmR2vto5jY", "IA8NHwhZ0mE", "3wkQ1VnV9MQ", "2Jwhzy_S8os",
            "J3xjF9M7McU", "kdEGkCbDpNo", "ljEb-Hk1RXM", "ewnP55nij-w",
            "ydTiEnOoZOw", "d15N1SJYna8", "JVGrP0rJb6I", "OLdtHKF-bF0",
            "mBuTbn52NwU", "pSX-55V5WDs", "gooO59AD_rs", "JssRfsHdp7E",
            "sTxUuiy72gg", "idShNGihgTo", "HazCE6VEUZg", "Jr15_es8qso",
            "1UVq6lwP8RY", "d4vJcflAObA"
        ];

        /* ── LA SALA DEGLI SCHERMI (home) ─────────────────────────────
           Un muro di tubi catodici nudi, incassati nel buio come in una sala
           di regia abbandonata: niente mobili, niente manopole. Il tubo grande
           in mezzo trasmette il video; tutti gli altri trasmettono la stessa
           cosa, ognuno col suo fosforo stanco (uno piu' freddo, uno che tira
           al rosso, uno che perde il quadro). Quando si passa al video dopo
           cambiano canale insieme, a cascata, con un lampo di neve.
           Davanti, poche sagome nere viste da dietro, controluce: il bordo
           acceso dagli schermi. Una non guarda gli schermi: guarda te. */
        const Tubo = ({ n = 0, grande = false, children }) => (
            <div className={`tubo f${n % 6}${grande ? ' tubo-grande' : ''}`} style={{ '--d': `${(n * 53) % 900}ms` }}>
                <div className="tv-schermo">
                    {children}
                    <span className="tv-neve"></span>
                    <span className="tv-righe"></span>
                    <span className="tv-vetro"></span>
                </div>
            </div>
        );
        const copertina = (id) => `https://img.youtube.com/vi/${id}/mqdefault.jpg`;
        const N_TUBI = 26;   // 26 intorno sul computer, 12 sul telefono (gli altri li nasconde il CSS)

        /* il pubblico: testa e spalle, viste da dietro (in un riquadro 200 x 200, la base in basso).
           La testa e' un pezzo a parte: ognuno la tiene un po' storta, e le spalle non sono mai pari */
        const TESTA = 'M100 30C122 30 134 48 134 70C134 80 133 86 131 90C136 86 139.5 90 137.5 97C135.5 104 131 106 128 104C125 112 120.5 116 117.5 120L119 138H81L82.5 120C79.5 116 75 112 72 104C69 106 64.5 104 62.5 97C60.5 90 64 86 69 90C67 86 66 80 66 70C66 48 78 30 100 30Z';
        const BUSTO = 'M83 124C61 133 34 139 19 155C8 167 4 185 2 200H198C196 185 192 167 181 155C166 139 139 133 117 124C110 127 90 127 83 124Z';
        const CAPPUCCIO = 'M100 20C132 20 149 44 149 76C149 99 142 114 133 124L131 138H69L67 124C58 114 51 99 51 76C51 44 68 20 100 20Z';
        const BUSTO_LARGO = 'M70 122C46 131 25 140 14 156C6 168 3 186 2 200H198C197 186 194 168 186 156C175 140 154 131 130 122C116 128 84 128 70 122Z';
        const Persona = ({ x, k, dy = 0, tipo, lontano, r = 0, sk = 0, sx = 1 }) => (
            <g transform={`translate(${(x - 100 * k).toFixed(1)} ${dy.toFixed(1)}) scale(${k})`} className={`persona${lontano ? ' lontano' : ''}${tipo === 'faccia' ? ' faccia' : ''}`}>
                <g transform={`translate(100 200) skewY(${sk}) scale(${sx} 1) translate(-100 -200)`}>
                    <path d={tipo === 'cappuccio' ? BUSTO_LARGO : BUSTO} />
                    {tipo === 'lunghi' && <path d="M62 96C60 118 54 134 46 146C62 150 76 146 84 136L86 122ZM138 96C140 118 146 134 154 146C138 150 124 146 116 136L114 122Z" />}
                </g>
                <g transform={`rotate(${r} 100 132)`}>
                    <path d={tipo === 'cappuccio' ? CAPPUCCIO : TESTA} />
                    {tipo === 'corti' && <path d="M67 60C67 39 82 27 100 27C118 26 132 37 134 58C130 51 125 49 120 52C115 44 107 43 101 47C95 42 86 44 82 51C77 48 71 52 67 60Z" />}
                    {tipo === 'cappello' && <><path d="M75 47C74 28 85 19 100 19C115 19 126 28 125 47Z" /><path d="M52 51C70 42 130 42 148 51C130 57 70 57 52 51Z" /></>}
                    {tipo === 'lunghi' && <path d="M64 72C62 45 79 27 100 27C121 27 138 45 136 72C137 88 139 100 141 110L118 118H82L59 110C61 100 63 88 64 72Z" />}
                    {tipo === 'faccia' && <g className="occhi-sala"><path d="M83 71Q89 67.6 95 71Q89 73.4 83 71Z" /><path d="M105 71Q111 67.6 117 71Q111 73.4 105 71Z" /></g>}
                </g>
            </g>
        );
        /* in orizzontale: sei persone, quella che ti guarda a destra del centro; in verticale: cinque */
        const PUBBLICO_LARGO = [
            { x: 430, k: .5, tipo: 'corti', lontano: true, r: -5 }, { x: 1235, k: .46, tipo: 'cappello', lontano: true, r: 4, sk: 2 },
            { x: 830, k: .7, tipo: 'cappello', r: -7, sk: 3 }, { x: 600, k: 1.05, tipo: 'cappuccio', r: 6, sk: -3, sx: .94 },
            { x: 1075, k: .95, tipo: 'faccia', r: -4, sk: 2 }, { x: 210, k: 1.55, tipo: 'corti', r: 8, sk: 4, sx: 1.04 }, { x: 1420, k: 1.62, tipo: 'lunghi', r: -3, sk: -2 },
        ];
        const PUBBLICO_STRETTO = [
            { x: 330, k: .42, tipo: 'cappello', lontano: true, r: 5 }, { x: 420, k: .6, tipo: 'corti', r: -6, sk: 3 },
            { x: 235, k: .78, tipo: 'faccia', r: -5, sk: 2 }, { x: 55, k: 1.3, tipo: 'corti', r: 9, sk: 4 }, { x: 560, k: 1.4, tipo: 'lunghi', r: -4, sk: -3 },
        ];
        const Pubblico = ({ W, H, gente, className }) => (
            <svg className={className} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax meet">
                {gente.map((p, i) => {
                    /* la base delle spalle sta sotto il bordo: piu' sei vicino, piu' sei tagliato */
                    const dy = H - 200 * p.k + 34 * p.k + (p.lontano ? -H * .09 : 0);
                    return <Persona key={i} {...p} dy={dy} />;
                })}
            </svg>
        );
        const Spettatori = () => (
            <div className="spettatori" aria-hidden="true">
                <Pubblico W={600} H={400} gente={PUBBLICO_STRETTO} className="stretta" />
                <Pubblico W={1600} H={330} gente={PUBBLICO_LARGO} className="larga" />
            </div>
        );

        const HeroSlideshow = () => {
            const [fading, setFading] = useState(false);
            const [slotA, setSlotA] = useState(0);
            const [slotB, setSlotB] = useState(1);
            const [activeSlot, setActiveSlot] = useState('A');
            const [readyA, setReadyA] = useState(false);
            const [readyB, setReadyB] = useState(false);
            const [isOffline, setIsOffline] = useState(!navigator.onLine);
            const [started, setStarted] = useState(false);
            const readyTimers = useRef({});

            useEffect(() => {
                const goOffline = () => setIsOffline(true);
                const goOnline = () => setIsOffline(false);
                window.addEventListener('offline', goOffline);
                window.addEventListener('online', goOnline);
                return () => {
                    window.removeEventListener('offline', goOffline);
                    window.removeEventListener('online', goOnline);
                };
            }, []);

            /* INTERNET BUONO → VIDEO, INTERNET SCARSO → RESTA LA GIF
               Prima si chiede al browser com'è la connessione (Chrome e
               Android lo sanno dire); se non lo sa, si misura quanto ci ha
               messo la GIF di sfondo a scaricarsi: nessun download in più.
               Finché non si sa, i video aspettano. */
            const [netOk, setNetOk] = useState(() => {
                const c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
                if (!c) return null;
                if (c.saveData) return false;
                if (c.effectiveType && /(^|-)(2g|3g)$/.test(c.effectiveType)) return false;
                if (typeof c.downlink === 'number' && c.downlink > 0 && c.downlink < 2) return false;
                return c.effectiveType ? true : null;
            });
            const misuraDallaGif = (e) => {
                if (netOk !== null) return;
                const url = e && e.currentTarget && e.currentTarget.currentSrc;
                const entry = performance.getEntriesByType('resource').reverse().find(r => url && r.name === url);
                if (!entry || !entry.duration) { setNetOk(true); return; }
                if (entry.transferSize > 0) {
                    const mbps = entry.transferSize * 8 / entry.duration / 1000;   // megabit al secondo
                    setNetOk(mbps >= 1.5);   // il file e' piccolo (la webp, 350 KB): conta di piu' l'attesa, quindi la soglia e' piu' bassa
                } else {
                    setNetOk(entry.duration < 2500);   // dalla cache o senza misura: basta il tempo
                }
            };
            useEffect(() => {
                const c = navigator.connection;
                if (!c || !c.addEventListener) return;
                // se la connessione peggiora mentre si guarda il sito, i video si fermano
                const onChange = () => { if (c.saveData || /(^|-)(2g|3g)$/.test(c.effectiveType || '')) setNetOk(false); };
                c.addEventListener('change', onChange);
                return () => c.removeEventListener('change', onChange);
            }, []);

            // Defer YouTube embeds slightly so page loads instantly for Google & users
            useEffect(() => {
                const timer = setTimeout(() => setStarted(true), 1800);
                const onFirstInteraction = () => {
                    setStarted(true);
                    cleanup();
                };
                const cleanup = () => {
                    window.removeEventListener('scroll', onFirstInteraction);
                    window.removeEventListener('touchstart', onFirstInteraction);
                    window.removeEventListener('mousemove', onFirstInteraction);
                };
                window.addEventListener('scroll', onFirstInteraction, { passive: true, once: true });
                window.addEventListener('touchstart', onFirstInteraction, { passive: true, once: true });
                window.addEventListener('mousemove', onFirstInteraction, { passive: true, once: true });
                return () => {
                    clearTimeout(timer);
                    cleanup();
                };
            }, []);

            const handleLoadA = () => {
                clearTimeout(readyTimers.current.A);
                readyTimers.current.A = setTimeout(() => setReadyA(true), 3500);
            };
            const handleLoadB = () => {
                clearTimeout(readyTimers.current.B);
                readyTimers.current.B = setTimeout(() => setReadyB(true), 3500);
            };

            useEffect(() => { setReadyA(false); }, [slotA]);
            useEffect(() => { setReadyB(false); }, [slotB]);

            useEffect(() => {
                if (!started) return;
                const interval = setInterval(() => {
                    setFading(true);
                    setTimeout(() => {
                        setActiveSlot(prev => {
                            if (prev === 'A') {
                                setSlotA(s => (s + 2) % HERO_VIDEOS.length);
                                return 'B';
                            } else {
                                setSlotB(s => (s + 2) % HERO_VIDEOS.length);
                                return 'A';
                            }
                        });
                        setFading(false);
                    }, 800);
                }, 10000);
                return () => clearInterval(interval);
            }, [started]);

            const embedUrl = (id) =>
                `https://www.youtube.com/embed/${id}?autoplay=1&mute=1&controls=0&modestbranding=1&rel=0&showinfo=0&loop=1&playlist=${id}&disablekb=1&iv_load_policy=3`;

            const iframeOpacity = (isActive, isReady) => {
                if (isOffline || !netOk || !isReady || !isActive || !started) return 0;
                return fading ? 0 : 0.92;
            };
            /* il canale di adesso: lo ripetono tutti i televisori */
            const ora = activeSlot === 'A' ? slotA : slotB;
            /* il cambio di canale: un lampo di neve su tutti, uno dopo l'altro */
            const [cambio, setCambio] = useState(0);
            useEffect(() => { if (fading) setCambio(c => c + 1); }, [fading]);

            /* il video e' in onda (anche durante il cambio): allora i televisori piccoli ripetono il suo canale */
            const inOnda = started && netOk && !isOffline && (readyA || readyB);
            const videoVisible = started && netOk && !fading && (
                (activeSlot === 'A' && readyA) ||
                (activeSlot === 'B' && readyB)
            );

            const iframeStyle = (isActive, isReady) => ({
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                border: 'none',
                transform: 'scale(1.36)',
                opacity: iframeOpacity(isActive, isReady),
                transition: 'opacity 1.2s ease-in-out',
                filter: 'grayscale(1) contrast(1.25) brightness(0.9)',
                pointerEvents: 'none',
                zIndex: 1,
            });

            return (
                <div className={`parete-tv absolute inset-0 z-0 overflow-hidden pointer-events-none${cambio % 2 ? ' cambio-a' : cambio ? ' cambio-b' : ''}`}>
                    {/* il muro dei tubi: in mezzo quello grande, dove va in onda il video */}
                    <div className="muro-tubi">
                    <Tubo grande>
                    {/* Layer 1: GIF */}
                    <img
                        src="giff-presentazione/bg.webp"
                        alt=""
                        onLoad={misuraDallaGif}
                        className="absolute inset-0 w-full h-full object-cover object-center filter grayscale contrast-125"
                        style={{
                            zIndex: 1,
                            opacity: videoVisible ? 0 : 0.8,
                            transition: 'opacity 1.2s ease-in-out',
                        }}
                    />

                    {/* Layer 2: YouTube iframes - Lazy loaded */}
                    {started && netOk && (
                        <iframe
                            key={`A-${slotA}`}
                            src={embedUrl(HERO_VIDEOS[slotA])}
                            allow="autoplay; encrypted-media"
                            allowFullScreen={false}
                            tabIndex={-1}
                            onLoad={handleLoadA}
                            style={iframeStyle(activeSlot === 'A', readyA)}
                            title="bg-a"
                        />
                    )}
                    {started && netOk && (activeSlot === 'B' || fading) && (
                        <iframe
                            key={`B-${slotB}`}
                            src={embedUrl(HERO_VIDEOS[slotB])}
                            allow="autoplay; encrypted-media"
                            allowFullScreen={false}
                            tabIndex={-1}
                            onLoad={handleLoadB}
                            style={iframeStyle(activeSlot === 'B', readyB)}
                            title="bg-b"
                        />
                    )}
                    </Tubo>
                    {Array.from({ length: N_TUBI }, (_, i) => (
                        <Tubo key={i} n={i + 1}>
                            {inOnda
                                ? <img key={ora} className="tv-copertina" src={copertina(HERO_VIDEOS[ora])} alt="" decoding="async" />
                                : <img className="tv-copertina" src="giff-presentazione/bg.webp" alt="" decoding="async" />}
                        </Tubo>
                    ))}
                    </div>
                    <RagnoFilo giu={150} ciclo={21} rit={7} />

                    {/* Layer 3: top-bottom gradient */}
                    <div
                        className="parete-buio absolute inset-0"
                        style={{ zIndex: 4, pointerEvents: 'none' }}
                    />
                    <Spettatori />
                </div>
            );
        };

        /* ── IL TITOLO, UNA LETTERA ALLA VOLTA ───────────────────────
           Prototipo: le lettere del nome non hanno tutte la stessa
           faccia. La parola si legge lo stesso perché lo scheletro è
           lo stesso (maiuscole, stessa altezza, stessa spaziatura), ma
           ogni segno arriva da un carattere diverso: sans, serif,
           macchina da scrivere. Vale per i titoli e per l'interfaccia;
           le descrizioni restano in un carattere solo — un testo lungo
           misto non si legge, un titolo misto sì. */
        /* ora un carattere solo, come tutto il sito: Consolas */
        const MIX_FONTS = [
            "var(--titoli)"
        ];

        const TitleMix = ({ text, className = "" }) => {
            const lettere = String(text || "").split("");
            return (
                <span className={className}>
                    {lettere.map((ch, i) => (
                        ch === " " ? <span key={i}> </span> : (
                            <span
                                key={i}
                                style={{
                                    fontFamily: MIX_FONTS[(i * 5 + lettere.length) % MIX_FONTS.length],
                                    fontWeight: i % 3 === 0 ? 700 : 400,
                                    fontStyle: i % 7 === 3 ? "italic" : "normal",
                                    letterSpacing: i % 2 ? "0.01em" : "-0.02em",
                                    display: "inline-block",
                                }}
                            >{ch}</span>
                        )
                    ))}
                </span>
            );
        };

        /* ── LA LUMACA CHE PASSA ────────────────────────────────────
           Un GIF, quando arriva in fondo al giro, ricomincia: non si
           ferma, e dal CSS non lo si riavvia. Per avere una passata ogni
           tanto, quindi, non basta nasconderlo e mostrarlo — alla
           quarantesima passata la lumaca sarebbe a metà del giro. Si
           ricostruisce il nodo: la `key` è il numero della passata, React
           toglie il vecchio `<img>` e ne mette uno nuovo, e il browser
           ricomincia dal primo fotogramma. In più, appena il nodo esiste,
           il `src` si toglie e si rimette: è il trucco che fa ripartire
           il GIF anche quando il browser tiene l'immagine in cache (e ce
           l'ha, perché il GIF si scalda appena la pagina si apre, non
           alla prima passata).
           I tempi: `LUMACA_GIRO` è la durata del GIF — ottanta fotogrammi
           da un decimo di secondo, otto secondi — e la stessa che passa
           al CSS in `--giro` per l'animazione; `LUMACA_ATTESA` è ogni
           quanto si riparte, quaranta secondi. La prima passata arriva
           dopo la prima attesa, non subito.
           Un `setInterval` per l'attesa, un `setTimeout` per la fine
           della scena, entrambi azzerati quando il componente se ne va:
           niente timer orfani che continuano a lavorare per una pagina
           che non c'è più. */
        const LUMACA_GIF = "lumaca/lumaca.gif";
        const LUMACA_GIRO = 8000;      // il GIF: 80 fotogrammi da 100 ms
        const LUMACA_ATTESA = 40000;   // una passata ogni quaranta secondi

        const HeroLumaca = () => {
            const [passata, setPassata] = useState(0);   // 0 = in attesa
            const imgRef = useRef(null);

            useEffect(() => {
                // Defer loading the 1.8MB gif so the initial page paint is instantaneous
                const timer = setTimeout(() => {
                    const scalda = new Image();
                    scalda.src = LUMACA_GIF;
                }, 3500);
                return () => clearTimeout(timer);
            }, []);

            useEffect(() => {
                let fine;
                const ogni = setInterval(() => {
                    setPassata(p => p + 1);      // nodo nuovo: si riparte da zero
                    clearTimeout(fine);
                    fine = setTimeout(() => setPassata(0), LUMACA_GIRO);
                }, LUMACA_ATTESA);
                return () => {
                    clearInterval(ogni);
                    clearTimeout(fine);
                };
            }, []);

            useEffect(() => {
                const img = imgRef.current;
                if (!img) return;
                // togliere e rimettere il `src` è il modo per far
                // ripartire un GIF anche quando è già in cache
                img.removeAttribute("src");
                img.setAttribute("src", LUMACA_GIF);
            }, [passata]);

            return (
                <div className="hero-lumaca-via" aria-hidden="true">
                    {passata > 0 && (
                        <div
                            key={passata}
                            className="hero-lumaca in-scena"
                            style={{ "--giro": LUMACA_GIRO + "ms" }}
                        >
                            <img ref={imgRef} src={LUMACA_GIF} alt="" />
                        </div>
                    )}
                </div>
            );
        };

        /* ── L'HERO ─────────────────────────────────────────────────
           Lo slideshow e il nome nel mezzo (piccolo e rosso). Attorno
           alle figure si vede l'home. */
        const Hero = ({ onScrollDown }) => {
            return (
                <section
                    id="home"
                    onClick={onScrollDown}
                    className="relative h-[85vh] md:h-[90vh] flex items-center justify-center overflow-hidden bg-black cursor-pointer select-none"
                >
                    <HeroSlideshow />

                    {/* la lumaca che passava in fondo non c'e' piu' (HeroLumaca resta qui sopra, spenta) */}

                    {/* il sigillo, disegnato a mano, sopra il nome (sito/sigillo.js) */}
                    <span className="hero-sigillo" dangerouslySetInnerHTML={{ __html: window.Sigillo ? window.Sigillo.svg() : '' }} />
                    <h1 className="hero-nome">Emanuele Baccigalupi</h1>
                    <p className="hero-cosa">regia · suono · immagine · codice</p>
                    <span className="hero-giu" aria-hidden="true">lavori &darr;</span>
                </section>
            );
        };

        /* ── I LAVORI ─────────────────────────────────────────────────
           Subito dopo il nome: tre lavori grandi e poi l'indice di tutto,
           come le voci di un registro. Niente schede lucide: fotogrammi
           veri, sbiaditi e rigati come un nastro, che si accendono quando
           li guardi; i titoli in tondo serif (l'unico carattere diverso
           dal Consolas del resto), i numeri in rosso. Un tocco porta alla
           sezione del lavoro. */
        const LAVORI_SCELTI = [
            { n: '01', id: 'kaoss', titolo: 'Radio KaOsS', tipo: 'serie di corti', riga: 'una radio per una generazione che non stringe un cazzo', img: 'https://img.youtube.com/vi/2Jwhzy_S8os/hqdefault.jpg' },
            { n: '02', id: 'cosmo', titolo: 'Memorie del Cosmo', tipo: 'cortometraggio', riga: "l'utopia di un astronauta che ha ucciso Dio", img: 'https://img.youtube.com/vi/kdEGkCbDpNo/hqdefault.jpg' },
            { n: '03', id: 'visual-ai', titolo: 'Visual & AI', tipo: 'video generativi', riga: 'creatività umana e potenza di calcolo, ibridate', img: 'https://img.youtube.com/vi/ydTiEnOoZOw/hqdefault.jpg' },
        ];
        const LAVORI_INDICE = [
            { n: '04', id: 'interattivo', titolo: 'Codice', tipo: 'giochi e mondi da attraversare' },
            { n: '05', id: 'illustrations', titolo: 'Illustrazioni', tipo: 'archivio di disegni' },
            { n: '06', id: 'materials', titolo: 'Canzoni & audio', tipo: 'venti pezzi in fila' },
            { n: '07', id: 'portfolio', titolo: 'Zona Larga', tipo: 'il mio computer' },
        ];
        const LavoriSection = ({ scrollToSection }) => (
            <section id="lavori" className="lavori relative bg-black border-b border-neutral-900">
                {/* qui niente passanti: sopra c'e' la platea davanti ai televisori */}
                <Soglia n={1} vuota />
                <div className="max-w-6xl mx-auto px-6 pt-16 pb-14 md:pt-24 md:pb-20">
                    <div className="flex items-baseline justify-between border-b border-neutral-800 pb-3 mb-8 md:mb-12">
                        <span className="text-[11px] tracking-[0.4em] uppercase text-red-600">lavori</span>
                        <span className="text-[10px] tracking-[0.3em] uppercase text-neutral-600">07 voci</span>
                    </div>

                    <div className="grid md:grid-cols-3 gap-10 md:gap-6">
                        {LAVORI_SCELTI.map((l) => (
                            <button key={l.id} type="button" onClick={() => scrollToSection(l.id)} className="lavoro text-left group">
                                <div className="lavoro-img">
                                    <img src={l.img} alt="" loading="lazy" decoding="async" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                                    <span className="lavoro-righe" aria-hidden="true"></span>
                                    <span className="lavoro-n">{l.n}</span>
                                </div>
                                <div className="mt-4 flex items-baseline justify-between gap-4">
                                    <h3 className="lavoro-titolo">{l.titolo}</h3>
                                    <span className="text-[10px] tracking-[0.25em] uppercase text-neutral-500 whitespace-nowrap">{l.tipo}</span>
                                </div>
                                <p className="mt-2 text-xs text-neutral-500 leading-relaxed">{l.riga}</p>
                            </button>
                        ))}
                    </div>

                    <ol className="mt-14 md:mt-20 border-t border-neutral-800">
                        {LAVORI_INDICE.map((l) => (
                            <li key={l.id}>
                                <button type="button" onClick={() => scrollToSection(l.id)} className="voce w-full grid grid-cols-[3rem_1fr_auto] md:grid-cols-[4rem_1fr_1fr_auto] items-baseline gap-3 py-4 md:py-5 border-b border-neutral-900 text-left">
                                    <span className="text-[11px] text-red-700">{l.n}</span>
                                    <span className="voce-titolo">{l.titolo}</span>
                                    <span className="hidden md:block text-[11px] tracking-[0.2em] uppercase text-neutral-600">{l.tipo}</span>
                                    <span className="voce-freccia text-neutral-700">&rarr;</span>
                                </button>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>
        );

        const IntroSection = ({ scrollToContact, scrollToBio, scrollToSection }) => (
            <section id="intro" className="pt-24 pb-16 md:pt-36 md:pb-24 bg-black border-b border-neutral-900">
                <div className="max-w-5xl mx-auto px-6 text-center">

                    {/* Navigation Control Bar - Intermediate position */}
                    <div className="tasti-soglia flex flex-row flex-wrap items-center justify-center gap-2 sm:gap-4 mb-12 max-w-3xl mx-auto px-2 sm:px-4">
                        <button
                            onClick={scrollToBio}
                            className="soglia-tasto px-3 py-2 sm:px-5 sm:py-2.5 text-[11px] sm:text-xs font-bold uppercase tracking-widest text-neutral-400 hover:text-white border border-neutral-800 hover:border-red-600 hover:bg-red-950/10 active:scale-95 transition-all duration-300 flex items-center gap-1.5 sm:gap-2 backdrop-blur-sm whitespace-nowrap"
                        >
                            <Corsia cast={['valigia']} />
                            <Icons.User className="w-3.5 h-3.5 text-neutral-500" />
                            <span>Chi Sono</span>
                        </button>
                        <button
                            onClick={() => scrollToSection('portfolio')}
                            className="soglia-tasto px-3 py-2 sm:px-5 sm:py-2.5 text-[11px] sm:text-xs font-bold uppercase tracking-widest text-neutral-400 hover:text-white border border-neutral-800 hover:border-red-600 hover:bg-red-950/10 active:scale-95 transition-all duration-300 flex items-center gap-1.5 sm:gap-2 backdrop-blur-sm whitespace-nowrap"
                        >
                            <Corsia cast={['saluta']} />
                            <Icons.Users className="w-3.5 h-3.5 text-neutral-500" />
                            <span>Collaborazioni</span>
                        </button>
                        <button
                            onClick={scrollToContact}
                            className="soglia-tasto px-3 py-2 sm:px-5 sm:py-2.5 text-[11px] sm:text-xs font-bold uppercase tracking-widest text-neutral-400 hover:text-white border border-neutral-800 hover:border-red-600 hover:bg-red-950/10 active:scale-95 transition-all duration-300 flex items-center gap-1.5 sm:gap-2 backdrop-blur-sm whitespace-nowrap"
                        >
                            <Corsia cast={['senzatesta']} />
                            <Icons.Mail className="w-3.5 h-3.5 text-neutral-500" />
                            <span>Contatti</span>
                        </button>
                        {/* SUBCONSCIO button */}
                        <button
                            onClick={() => triggerSubconsciousEffect(() => window.location.href = 'subconscio/subconscio.html')}
                            className="soglia-tasto px-3 py-2 sm:px-5 sm:py-2.5 text-[11px] sm:text-xs font-bold uppercase tracking-widest text-neutral-400 hover:text-white border border-neutral-800 hover:border-red-600 hover:bg-red-950/20 active:scale-95 transition-all duration-300 flex items-center gap-1.5 sm:gap-2 backdrop-blur-sm whitespace-nowrap group"
                            title="Entra nel Subconscio"
                        >
                            <Corsia cast={['lumaca']} />
                            <span className="text-sm font-bold text-red-600 select-none group-hover:scale-125 transition-transform inline-block" aria-hidden="true">?</span>
                            <span>Subconscio</span>
                        </button>
                    </div>

                    {/* Poetic Dedication Section */}
                    <div className="mb-12 max-w-xl mx-auto text-center px-4">
                        <p className="italic text-xs md:text-sm text-neutral-400 leading-relaxed font-light">
                            "La fantasia è la fiaba della perduta gente, che si confonde nella freschezza ritrovata, spesso smarrita da vivi. Passeggio nel mondo, cittadino del cosmo: un passo, un solco, cammino dell'umanità."
                        </p>
                    </div>

                    {/* Quick Nav Grid - Ordered by Site Flow */}
                    <div className="hidden">   {/* i riquadri delle zone non servono piu' (ne' dal telefono ne' dal computer): c'e' il menu */}
                        {/* 0. Radio Live Card */}
                        <div
                            onClick={() => window.open('RadioKaoSs/index.html', '_blank')}
                            className="border p-6 hover:bg-red-950/20 hover:border-red-600 transition-all duration-300 cursor-pointer group backdrop-blur-sm relative overflow-hidden flex flex-col justify-between min-h-[140px] text-left"
                            style={{ backgroundColor: '#3b0a0a', color: '#cc8888', borderColor: '#5a1a1a' }}
                        >
                            <span className="absolute top-4 right-4 flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                            </span>
                            <Icons.Radio className="w-6 h-6 text-red-400 transition-colors animate-pulse" />
                            <h3 className="text-[11px] font-bold text-red-300 group-hover:text-white uppercase tracking-widest mt-6">Radio Live</h3>
                        </div>

                        {/* 1. Sound Design -> Kaoss */}
                        <div onClick={() => scrollToSection('kaoss')} className="bg-neutral-950/40 border border-neutral-900/80 p-6 hover:border-red-900/80 hover:bg-neutral-900/20 transition-all duration-300 cursor-pointer group backdrop-blur-sm relative overflow-hidden flex flex-col justify-between min-h-[140px] text-left">
                            <span className="absolute top-4 right-4 text-[10px] font-mono text-neutral-700 group-hover:text-red-600/40 transition-colors">01 / I</span>
                            <Icons.Mic2 className="w-6 h-6 text-neutral-600 group-hover:text-red-500 transition-colors" />
                            <h3 className="text-[11px] font-bold text-neutral-400 group-hover:text-white uppercase tracking-widest mt-6">Sound Design</h3>
                        </div>

                        {/* 2. Videomaking -> Cosmo */}
                        <div onClick={() => scrollToSection('cosmo')} className="bg-neutral-950/40 border border-neutral-900/80 p-6 hover:border-red-900/80 hover:bg-neutral-900/20 transition-all duration-300 cursor-pointer group backdrop-blur-sm relative overflow-hidden flex flex-col justify-between min-h-[140px] text-left">
                            <span className="absolute top-4 right-4 text-[10px] font-mono text-neutral-700 group-hover:text-red-600/40 transition-colors">02 / II</span>
                            <Icons.Film className="w-6 h-6 text-neutral-600 group-hover:text-red-500 transition-colors" />
                            <h3 className="text-[11px] font-bold text-neutral-400 group-hover:text-white uppercase tracking-widest mt-6">Videomaking</h3>
                        </div>

                        {/* 3. Visual & AI -> Visual AI */}
                        <div onClick={() => scrollToSection('visual-ai')} className="bg-neutral-950/40 border border-neutral-900/80 p-6 hover:border-red-900/80 hover:bg-neutral-900/20 transition-all duration-300 cursor-pointer group backdrop-blur-sm relative overflow-hidden flex flex-col justify-between min-h-[140px] text-left">
                            <span className="absolute top-4 right-4 text-[10px] font-mono text-neutral-700 group-hover:text-red-600/40 transition-colors">03 / III</span>
                            <Icons.Eye className="w-6 h-6 text-neutral-600 group-hover:text-red-500 transition-colors" />
                            <h3 className="text-[11px] font-bold text-neutral-400 group-hover:text-white uppercase tracking-widest mt-6">Visual & AI</h3>
                        </div>

                        {/* 4. Programmatore -> Interattivo */}
                        <div onClick={() => scrollToSection('interattivo')} className="bg-neutral-950/40 border border-neutral-900/80 p-6 hover:border-red-900/80 hover:bg-neutral-900/20 transition-all duration-300 cursor-pointer group backdrop-blur-sm relative overflow-hidden flex flex-col justify-between min-h-[140px] text-left">
                            <span className="absolute top-4 right-4 text-[10px] font-mono text-neutral-700 group-hover:text-red-600/40 transition-colors">04 / IV</span>
                            <Icons.Code className="w-6 h-6 text-neutral-600 group-hover:text-red-500 transition-colors" />
                            <h3 className="text-[11px] font-bold text-neutral-400 group-hover:text-white uppercase tracking-widest mt-6">Codice</h3>
                        </div>

                        {/* 5. Illustratore -> Illustrations */}
                        <div onClick={() => scrollToSection('illustrations')} className="bg-neutral-950/40 border border-neutral-900/80 p-6 hover:border-red-900/80 hover:bg-neutral-900/20 transition-all duration-300 cursor-pointer group backdrop-blur-sm relative overflow-hidden flex flex-col justify-between min-h-[140px] text-left">
                            <span className="absolute top-4 right-4 text-[10px] font-mono text-neutral-700 group-hover:text-red-600/40 transition-colors">05 / V</span>
                            <Icons.PenTool className="w-6 h-6 text-neutral-600 group-hover:text-red-500 transition-colors" />
                            <h3 className="text-[11px] font-bold text-neutral-400 group-hover:text-white uppercase tracking-widest mt-6">Illustrazione</h3>
                        </div>
                    </div>
                </div>
            </section>
        );
        /* i dodici visual: i primi tre si vedono subito, gli altri si allargano con la manovella */
        const VISUAL_AI = [
            { label: "Tele KaOsS !!!!", videoId: "ydTiEnOoZOw" },
            { label: "Nadia", videoId: "d15N1SJYna8" },
            { label: "Il Pagliaccio", videoId: "JVGrP0rJb6I" },
            { label: "Destino Formicaio", videoId: "dKZavelqOng" },
            { label: "Satan", videoId: "TzRSjsjwbbY" },
            { label: "Generazione Madama Morte", videoId: "1UVq6lwP8RY" },
            { label: "Madama Morte", videoId: "wfAFZMxOLRE" },
            { label: "L'arcangelo fa il punto", videoId: "d4vJcflAObA" },
            { label: "Lettera di Dio", videoId: "aSD5oB4C2k0" },
            { label: "Mastica e Sputa", videoId: "OLdtHKF-bF0" },
            { label: "Portare del Cibo", videoId: "Xd2jEPdJ4EM" },
            { label: "Appunti di Dio", videoId: "mBuTbn52NwU" },
        ];
        const riquadroVisual = (v) => (
            <div key={v.videoId} className="aspect-video bg-neutral-900 border border-neutral-800 relative shadow-lg shadow-red-900/10">
                <VideoPlaceholder label={v.label} extraClass="w-full h-full" videoId={v.videoId} />
            </div>
        );
        const VisualAISection = () => (
            <section id="visual-ai" className="relative py-12 md:py-24 bg-neutral-950 border-t border-neutral-900">
                <Discesa n={0} />
                <span className="pellicola" aria-hidden="true"><i></i></span>
                <div className="con-cinepresa relative max-w-7xl mx-auto px-6">
                    <Cinepresa />
                    <h2 className="brand-font text-3xl text-white mb-8">Visual <span className="text-neutral-600">&amp; AI art</span></h2>

                    <div className="prose prose-invert text-neutral-400 mb-12 max-w-3xl">
                        <p className="text-lg leading-relaxed">
                            Esplorazione delle nuove frontiere dell'arte generativa e del visual design.
                            Unendo creatività umana e potenza di calcolo, creazione di visual e contenuti che ibridano il controllo umano e l'intelligenza artificiale.
                        </p>
                    </div>

                    <div className="scorri grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                        {VISUAL_AI.slice(0, 3).map(riquadroVisual)}
                    </div>
                    <Espandi id="visual-tutti" chiuso="esplora tutti i visual" aperto="richiudi">
                        <div className="scorri grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                            {VISUAL_AI.slice(3).map(riquadroVisual)}
                        </div>
                    </Espandi>
                </div>
            </section>
        );

        /* ── la GIF del Codice ───────────────────────────────────────
           Non è più un disegno: è la GIF che gira nel gioco (il
           giocatore di simbolo, lo stesso che si muove nella sala
           interattiva). Il clic porta nel museo, nella sala interattiva
           — quella che nel menu si chiama «Codice». L'aria intorno è
           quella del tubo catodico: righe, vignetta, come sulla parete
           del museo.
           La GIF pesa, quindi si carica solo quando il riquadro si
           avvicina allo schermo (loading="lazy"): chi non arriva fin
           qui non la scarica. Per cambiarla basta il src. */
        const ArchivesRabbit = () => {
            /* un tocco su Charles (o sulla scritta) non porta piu' dritto nel museo: si sceglie dove seguirlo */
            const [scegli, setScegli] = useState(false);
            const entra = () => setScegli(true);
            const vai = (dove) => { window.location.href = dove === '3d' ? "radio-kaoss.html" : "museo.html?intero=1"; };

            return (
                <div className="mb-12 flex flex-col sm:flex-row items-center gap-6 sm:gap-10 border border-neutral-900 bg-neutral-950/60 p-4 md:p-6">
                    <button
                        type="button"
                        onClick={entra}
                        aria-label="Clicca sul coniglio e seguilo nel museo"
                        className="relative shrink-0 w-full sm:w-[260px] h-[190px] bg-black border border-neutral-800 hover:border-red-600 focus:outline-none focus:border-red-600 transition-colors group cursor-pointer overflow-hidden"
                    >
                        {/* Charles su nastro VHS: l'immagine, due copie sdoppiate (rosso e blu),
                            la banda di disturbo che scorre e il tremolio del nastro */}
                        <div className="vhs absolute inset-0 transition-transform duration-300 group-hover:scale-105">
                            <img src="immagini/personaggi/charles.png" alt="Charles" loading="lazy" decoding="async" className="vhs-img" />
                            <img src="immagini/personaggi/charles.png" alt="" aria-hidden="true" loading="lazy" decoding="async" className="vhs-img vhs-r" />
                            <img src="immagini/personaggi/charles.png" alt="" aria-hidden="true" loading="lazy" decoding="async" className="vhs-img vhs-b" />
                            <span className="vhs-band" aria-hidden="true"></span>
                            <span className="vhs-rec" aria-hidden="true">▶ PLAY</span>
                        </div>
                        {/* le righe del tubo e la vignetta: l'aria del museo */}
                        <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0"
                            style={{
                                background:
                                    "repeating-linear-gradient(to bottom, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 1px, transparent 1px, transparent 3px)," +
                                    "radial-gradient(ellipse at 50% 50%, transparent 52%, rgba(0,0,0,0.55) 100%)",
                                mixBlendMode: "multiply",
                            }}
                        />
                        <span className="absolute bottom-2 right-3 text-[9px] font-mono uppercase tracking-[0.25em] text-neutral-600 group-hover:text-red-500 transition-colors">entra ↦</span>
                    </button>
                    {!scegli ? (
                        <button type="button" onClick={entra} className="text-center sm:text-left cursor-pointer">
                            <p className="brand-font text-2xl md:text-3xl leading-tight text-white">
                                clicca su di me<br />
                                <span className="text-red-600">e seguimi!</span>
                            </p>
                            <p className="mt-3 text-neutral-500 text-[11px] font-mono uppercase tracking-wider max-w-sm leading-relaxed">
                                il coniglio sa la strada: tu scegli quale.
                            </p>
                        </button>
                    ) : (
                        <div className="text-center sm:text-left w-full sm:w-auto">
                            <p className="brand-font text-xl md:text-2xl leading-tight text-white mb-4">dove mi segui?</p>
                            <div className="flex gap-3 justify-center sm:justify-start">
                                <button type="button" onClick={() => vai('2d')} className="group flex-1 sm:flex-none min-w-[120px] px-5 py-4 border border-neutral-700 hover:border-red-600 hover:bg-red-950/30 active:scale-95 transition-all text-left">
                                    <span className="block text-2xl font-bold text-white group-hover:text-red-500">2D</span>
                                    <span className="block mt-1 text-[10px] font-mono uppercase tracking-widest text-neutral-500">il museo</span>
                                </button>
                                <button type="button" onClick={() => vai('3d')} className="group flex-1 sm:flex-none min-w-[120px] px-5 py-4 border border-neutral-700 hover:border-red-600 hover:bg-red-950/30 active:scale-95 transition-all text-left">
                                    <span className="block text-2xl font-bold text-white group-hover:text-red-500">3D</span>
                                    <span className="block mt-1 text-[10px] font-mono uppercase tracking-widest text-neutral-500">il sito 3D</span>
                                </button>
                            </div>
                            <button type="button" onClick={() => setScegli(false)} className="mt-3 text-[10px] font-mono uppercase tracking-widest text-neutral-600 hover:text-white">annulla</button>
                        </div>
                    )}
                </div>
            );
        };

        const IllustrationsSection = () => {
            const [selectedImage, setSelectedImage] = useState(null);

            // Lightbox controls
            const [touchStart, setTouchStart] = useState(null);
            const [touchEnd, setTouchEnd] = useState(null);

            // Swipe handlers
            const minSwipeDistance = 50;
            const onTouchStart = (e) => {
                setTouchEnd(null);
                setTouchStart(e.targetTouches[0].clientX);
            }
            const onTouchMove = (e) => setTouchEnd(e.targetTouches[0].clientX);
            const onTouchEnd = () => {
                if (!touchStart || !touchEnd) return;
                const distance = touchStart - touchEnd;
                const isLeftSwipe = distance > minSwipeDistance;
                const isRightSwipe = distance < -minSwipeDistance;
                if (isLeftSwipe) handleNext();
                if (isRightSwipe) handlePrev();
            }

            // Keyboard navigation
            useEffect(() => {
                const handleKeyDown = (e) => {
                    if (!selectedImage) return;
                    if (e.key === 'ArrowLeft') handlePrev(e);
                    if (e.key === 'ArrowRight') handleNext(e);
                    if (e.key === 'Escape') closeLightbox();
                };

                window.addEventListener('keydown', handleKeyDown);
                return () => window.removeEventListener('keydown', handleKeyDown);
            }, [selectedImage]);

            const voceFoto = useRef(null);
            const openLightbox = (item) => {
                setSelectedImage(item);
                document.body.style.overflow = 'hidden';
                if (window.Storia && !voceFoto.current) voceFoto.current = window.Storia.apri(() => { voceFoto.current = null; setSelectedImage(null); document.body.style.overflow = 'auto'; });
            };

            const closeLightbox = () => {
                setSelectedImage(null);
                document.body.style.overflow = 'auto';
                if (voceFoto.current && window.Storia) { window.Storia.chiuso(voceFoto.current); voceFoto.current = null; }
            };

            const galleryItems = [
                // Series: Proteggi ciò che era (Reduced to single)
                { src: "illustrazioni/3.jpeg", title: "Protezione", series: "Proteggi ciò che era" },
                // Singles
                { src: "illustrazioni/4.png", title: "Ricorda chi sei" },
                { src: "illustrazioni/5.jpg", title: "Nascondi le mani" },
                { src: "illustrazioni/6.jpg", title: "Ricordo di terra" },
                { src: "illustrazioni/9.png", title: "Pagliaccio" },
                { src: "illustrazioni/10.png", title: "Dormi e sogna" },
                { src: "illustrazioni/11.jpeg", title: "Nella bottiglia" },
                { src: "illustrazioni/12.jpeg", title: "Provocazione" },
                { src: "illustrazioni/13.png", title: "Stretta" },
                { src: "illustrazioni/14.jpg", title: "Funambolo" },
                { src: "illustrazioni/15.jpg", title: "Persa nel bosco" },
                { src: "illustrazioni/impegno.jpeg", title: "Impegno" },
                { src: "illustrazioni/pasaggio.jpeg", title: "Passaggio" },
                { src: "illustrazioni/simboli.jpeg", title: "Sono solo simboli" },
                { src: "illustrazioni/whisky.jpeg", title: "Whisky" }
            ];

            const handlePrev = (e) => {
                e && e.stopPropagation();
                if (!selectedImage) return;
                const currentIndex = galleryItems.findIndex(img => img.src === selectedImage.src);
                const prevIndex = (currentIndex - 1 + galleryItems.length) % galleryItems.length;
                setSelectedImage(galleryItems[prevIndex]);
            };

            const handleNext = (e) => {
                e && e.stopPropagation();
                if (!selectedImage) return;
                const currentIndex = galleryItems.findIndex(img => img.src === selectedImage.src);
                const nextIndex = (currentIndex + 1) % galleryItems.length;
                setSelectedImage(galleryItems[nextIndex]);
            };

            /* un quadro dell'archivio (diviso in due: i primi dieci, gli altri dietro la manovella) */
            const quadro = (item, index) => (
                                <div key={index} onClick={() => openLightbox(item)} className="group relative aspect-square bg-black border border-neutral-800 cursor-pointer overflow-hidden">
                                    <img src={item.src} alt={item.title} loading="lazy" decoding="async" className="w-full h-full object-contain opacity-60 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500 grayscale group-hover:grayscale-0" />

                                    {/* Hover Overlay */}
                                    <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black via-black/80 to-transparent translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                                        <h4 className="text-white font-bold text-xs uppercase tracking-wider truncate">{item.title}</h4>
                                        <div className="w-4 h-0.5 bg-red-600 mt-1"></div>
                                    </div>

                                    {/* Zoom Icon */}
                                    <div className="absolute top-2 right-2 bg-black/50 p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 backdrop-blur-sm">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>
                                    </div>
                                </div>
            );

            return (
                <section id="illustrations" className="py-12 md:py-24 bg-black border-t border-neutral-900 relative">
                    <Discesa n={1} />
                    <Soglia n={2} />
                    <RagnoFilo giu={170} ciclo={17} rit={3} />
                    <div className="max-w-7xl mx-auto px-6">
                        <div className="flex flex-col md:flex-row justify-between items-end mb-12">
                            <div>
                                <h2 className="brand-font text-3xl text-white mb-4">Archivio <span className="text-neutral-600">illustrazioni</span></h2>
                            </div>
                        </div>

                        <div className="relative">
                        <Corsia cast={['ragno', 'senzatesta', 'lettore']} />
                        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                            {galleryItems.slice(0, 10).map((item, index) => quadro(item, index))}
                        </div>
                        </div>
                        <Espandi id="illustrazioni-tutte" chiuso="apri tutto l'archivio" aperto="richiudi l'archivio">
                            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                                {galleryItems.slice(10).map((item, i) => quadro(item, i + 10))}
                            </div>
                        </Espandi>
                    </div>

                    {/* Lightbox Modal */}
                    {selectedImage && (
                        <div
                            className="fixed inset-0 z-[60] bg-black/95 flex items-center justify-center p-4 backdrop-blur-sm touch-none"
                            onClick={closeLightbox}
                            onTouchStart={onTouchStart}
                            onTouchMove={onTouchMove}
                            onTouchEnd={onTouchEnd}
                        >
                            <button onClick={closeLightbox} className="absolute top-6 right-6 text-white hover:text-red-500 transition-colors z-[70]">
                                <Icons.X className="w-8 h-8" />
                            </button>

                            {/* Nav Buttons (Desktop/Tablet) */}
                            <button
                                onClick={handlePrev}
                                className="absolute left-4 top-1/2 -translate-y-1/2 text-white/50 hover:text-white z-[70] hidden md:block p-4"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
                            </button>
                            <button
                                onClick={handleNext}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-white/50 hover:text-white z-[70] hidden md:block p-4"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
                            </button>

                            <div className="max-w-4xl max-h-[90vh] flex flex-col items-center relative" onClick={(e) => e.stopPropagation()}>
                                {/* Image Frame */}
                                <div className="relative border-4 border-neutral-900 bg-neutral-900 shadow-2xl select-none">
                                    <img
                                        src={selectedImage.src}
                                        alt={selectedImage.title}
                                        loading="lazy"
                                        decoding="async"
                                        className="max-w-full max-h-[80vh] w-auto h-auto object-contain block pointer-events-none"
                                    />
                                </div>

                                {/* Caption/Plaque */}
                                <div className="mt-6 text-center select-none">
                                    <h3 className="text-2xl text-white font-bold brand-font tracking-wide mb-1">{selectedImage.title}</h3>
                                    <p className="text-red-600 text-xs uppercase tracking-[0.2em] font-bold">Emanuele Baccigalupi</p>
                                    {selectedImage.series && <p className="text-neutral-500 text-xs mt-2 italic">Serie: {selectedImage.series}</p>}
                                </div>
                            </div>
                        </div>
                    )}
                </section>
            );
        };

        /* ---- Zona Larga: il computer ----------------------------------
           Non è più una rubrica: è il mio computer. Uno schermo bianco
           con le cartelle del sito; ci si clicca dentro e si accende il
           desktop vero (desktop/index.html). Le collaborazioni stanno lì,
           nella cartella Collaborazioni. */
        const PortfolioSection = () => {
            const [acceso, setAcceso] = useState(false);
            const cartelle = ['Radio KaOsS', 'Memorie del Cosmo', 'Visual & AI', 'Codice', 'Illustrazioni', 'Materiali', 'Collaborazioni', 'Sito 3D'];
            return (
                <section id="portfolio" className="relative py-12 md:py-24 bg-neutral-950 border-t border-neutral-900">
                    <Discesa n={2} />
                    <Soglia n={3} />
                    <div className="max-w-7xl mx-auto px-6">
                        <div className="mb-12">
                            <span className="text-red-600 font-mono text-xs uppercase tracking-[0.3em] mb-4 block">Il computer</span>
                            <h2 className="section-title text-white mb-6">Zona<br /><span className="text-neutral-600">Larga</span></h2>
                            <div className="prose prose-invert text-neutral-400 leading-relaxed max-w-2xl">
                                <p>
                                    <strong>Zona Larga</strong> è il mio computer. Un desktop con tutte le cartelle del sito: Radio KaOsS, Memorie del Cosmo, i visual, i giochi, i disegni, le canzoni, le collaborazioni.
                                    Dentro ogni cartella ci sono i file: li apri e li guardi. C'è anche la cartella <strong>Sito 3D</strong>, con un collegamento per ogni stanza del sito in tre dimensioni.
                                </p>
                                <p className="text-neutral-500 text-sm">Clicca dentro lo schermo per accenderlo.</p>
                            </div>
                        </div>

                        {/* il computer */}
                        <Espandi id="zona-computer" chiuso="tira fuori il computer" aperto="rimetti via il computer">
                        <div className="max-w-5xl mx-auto pt-14">
                            <div className="relative bg-neutral-800 p-3 md:p-5 rounded-md border border-neutral-700 shadow-2xl shadow-black">
                                <Corsia cast={['carrozzina', 'ragno', 'ombrello']} />
                                <div className="relative w-full bg-black overflow-hidden" style={{ aspectRatio: '16 / 10' }}>
                                    {acceso ? (
                                        <iframe src="desktop/index.html" title="Zona Larga · accesso ai file dell'artista" className="absolute inset-0 w-full h-full border-0" allow="autoplay; fullscreen; gyroscope; accelerometer" allowFullScreen></iframe>
                                    ) : (
                                        <button type="button" onClick={() => { if (window.innerWidth < 768) window.open("desktop/index.html", "_blank", "noopener"); else { setAcceso(true); if (window.Storia) window.Storia.apri(() => setAcceso(false)); } }} aria-label="accedi al computer" className="absolute inset-0 w-full h-full cursor-pointer group" style={{ fontFamily: 'var(--pc)' }}>
                                            <span className="absolute inset-0 bg-black flex items-center justify-center">
                                                <span className="text-neutral-200 text-sm md:text-base tracking-wide group-hover:text-white">accedi<span className="animate-pulse">_</span></span>
                                            </span>
                                        </button>
                                    )}
                                </div>
                            </div>
                            <div className="mx-auto w-1/4 h-6 bg-neutral-800 border-x border-neutral-700"></div>
                            <div className="mx-auto w-2/5 h-2 bg-neutral-700 rounded-sm"></div>
                            <div className="flex justify-center gap-6 mt-6 text-xs font-mono uppercase tracking-widest">
                                <a href="desktop/index.html" target="_blank" rel="noopener" className="text-neutral-400 hover:text-red-500">apri a tutto schermo</a>
                                <a href="radio-kaoss.html" target="_blank" rel="noopener" className="text-neutral-400 hover:text-red-500">museo 3D · radio kaoss</a>
                            </div>
                        </div>
                        </Espandi>
                    </div>
                </section>
            );
        };

        const CosmoSection = () => {
            const [showConcept, setShowConcept] = useState(false);

            return (
                <section id="cosmo" className="cosmo-cyber relative py-12 md:py-24 bg-black border-t border-neutral-900">
                    <Discesa n={3} />
                    <Pendoli />
                    <Astrolabio />
                    <RagnoFilo lato="sinistra" giu={190} ciclo={23} rit={6} />
                    <span className="banda" aria-hidden="true"></span>
                    <div className="max-w-7xl mx-auto px-6">
                        <div className="grid lg:grid-cols-12 gap-16">
                            {/* Left Column: Narrative */}
                            <div className="lg:col-span-5">
                                <span className="inline-block px-3 py-1 border border-neutral-700 text-neutral-400 text-xs font-mono mb-6">CORTOMETRAGGIO</span>
                                <Terminale />
                                <h2 className="section-title text-white mb-8"><span className="titolo-scala glitch" data-t={"Memorie\ndel Cosmo"}>Memorie<br /><span className="text-neutral-600">del Cosmo</span><Scala /></span></h2>

                                <div className="prose prose-invert text-neutral-400 leading-relaxed text-justify-custom space-y-6">
                                    <div className="border-l-2 border-red-600 pl-6 py-2 italic text-neutral-500">
                                        "L'utopia di un astronauta che ha ucciso Dio, raccontata dai frammenti di un universo in rovina."
                                    </div>
                                    <p>
                                        La storia è narrata nell'anno 3013 "dopo Tix" da <strong>B-E-P-E</strong>, l'unica creatura nata dopo il "grande boom".
                                        Utilizzando un macchinario di sua invenzione in una vecchia fabbrica della <em>Edward Industries</em>, recupera file video corrotti dal computer del padre, <strong>Edward White</strong>, per ricostruire la storia di una guerra millenaria.
                                    </p>
                                </div>

                                <div className="flex flex-col items-start gap-4 mt-10">
                                    <button
                                        onClick={() => setShowConcept(true)}
                                        className="text-sm font-bold text-white border-b border-red-600 hover:text-red-500 transition-colors uppercase tracking-widest pb-1"
                                    >
                                        Leggi il Concept Completo
                                    </button>

                                    <a href="https://youtube.com/playlist?list=PL2-jals9QfMgZeUaqvS8HNBBGHZIFJe6R&si=zUiID0QZGkbCB3UC" target="_blank" className="inline-flex items-center text-white border-b border-neutral-700 pb-1 hover:text-white hover:border-white transition-colors uppercase tracking-widest text-sm font-bold">
                                        Vai al Corto Sperimentale <Icons.ArrowRight className="ml-2 w-4 h-4" />
                                    </a>
                                </div>
                            </div>

                            {/* Right Column: Video Extracts Interface */}
                            <div className="lg:col-span-7">

                                {/* Video di Presentazione */}
                                <div className="mb-2">
                                    <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-white bg-red-600 px-2 py-1">
                                        <span className="w-1.5 h-1.5 rounded-full bg-white inline-block"></span>
                                        Presentazione
                                    </span>
                                </div>
                                <div className="hud mb-6 aspect-video w-full">
                                    <VideoPlaceholder label="Presentazione Memorie del Cosmo" extraClass="w-full h-full" videoId="J3xjF9M7McU" />
                                </div>



                                {/* Episodi & Approfondimenti */}
                                <div className="mb-2">
                                    <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-white border border-neutral-700 px-2 py-1">
                                        Estratti & Approfondimenti
                                    </span>
                                </div>
                                <div className="scorri grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="aspect-video">
                                        <VideoPlaceholder label="La Danza" extraClass="w-full h-full" videoId="ljEb-Hk1RXM" />
                                    </div>
                                    <div className="aspect-video">
                                        <VideoPlaceholder label="L'Occhio nel Cielo" extraClass="w-full h-full" videoId="ewnP55nij-w" />
                                    </div>
                                </div>
                            </div>
                        </div>
                        <Espandi id="cosmo-corto" chiuso="il corto sperimentale · espandi" aperto="richiudi il corto">
                            <CortoSperimentale />
                        </Espandi>
                    </div>

                    {/* Concept Modal */}
                    {showConcept && (
                        <div className="fixed inset-0 z-[60] bg-black/95 flex items-center justify-center p-4 backdrop-blur-md" onClick={() => setShowConcept(false)}>
                            <div className="bg-neutral-900 border border-neutral-800 w-full max-w-4xl max-h-[80vh] overflow-y-auto p-8 md:p-12 relative shadow-2xl" onClick={e => e.stopPropagation()}>
                                <button
                                    onClick={() => setShowConcept(false)}
                                    className="absolute top-6 right-6 text-neutral-400 hover:text-white"
                                >
                                    <Icons.X />
                                </button>

                                <h3 className="brand-font text-3xl text-white mb-2 border-b border-red-600 pb-4 inline-block">Memorie del Cosmo: Concept</h3>
                                <p className="text-red-600 font-mono text-xs uppercase tracking-[0.2em] mb-8">"L'utopia di un astronauta che ha ucciso Dio, raccontata dai frammenti di un universo in rovina."</p>

                                <div className="prose prose-invert prose-lg text-neutral-300 space-y-8 font-sans">
                                    <div>
                                        <h4 className="text-white font-bold text-lg uppercase tracking-widest mb-3">1. Il Protagonista: B-E-P-E e i Simulacri della Memoria</h4>
                                        <p>
                                            La storia è narrata dal punto di vista di B-E-P-E, l'unica creatura nata dopo il "grande boom", ovvero l'evento che ha segnato la morte di Dio e la simultanea scomparsa di suo padre. B-E-P-E è il figlio di Edward White e di Madame Morte (il dodicesimo apostolo divino). Nell'anno 3013 "dopo Tix" (il nuovo calendario post-cristiano), B-E-P-E tiene un video-diario per riordinare gli eventi di una guerra millenaria. Attualmente vive sul pianeta TX, un ex polo industriale nevralgico per la raffinazione del Dupronio, ora devastato dai glitch che dissolvono la realtà. B-E-P-E ha ereditato una variante del dono paterno: ha la capacità di leggere la coscienza umana e tramutare le emozioni in immagini video o simulacri. Utilizzando un macchinario di sua invenzione situato in una vecchia fabbrica abbandonata della Edward Industries, recupera i file video corrotti dal computer del padre per ricostruire la storia del cosmo e mostrarla ai sopravvissuti.
                                        </p>
                                    </div>

                                    <div>
                                        <h4 className="text-white font-bold text-lg uppercase tracking-widest mb-3">2. L'Ascesa di Edward White: Da Astronauta a "Occhio nel Cielo"</h4>
                                        <p>
                                            Edward White era un astronauta dotato fin da piccolo di un potere telepatico latente che gli permetteva di leggere il pensiero a sette metri di distanza. Dopo essere sparito per anni nelle profondità del cosmo durante una missione, è venuto a conoscenza dell'esistenza dell'Assoluto (Dio) grazie a Barbax (il "Tix della vita", ovvero un Prometeo alieno che si rivelerà essere Gesù). I poteri di Edward si sono espansi fino a permettergli di ascoltare i pensieri dell'intero universo, trasformandolo di fatto nell'"Occhio nel Cielo".
                                        </p>
                                    </div>

                                    <div>
                                        <h4 className="text-white font-bold text-lg uppercase tracking-widest mb-3">3. La Edward Industries e la Crociata contro la Paranoia Divina</h4>
                                        <p>
                                            Ritenendo il Creatore un despota paranoico, colpevole di aver abbandonato l'umanità alla fame, alla sete e alla paura, Edward ha deciso di annientarlo. Ha fondato la gigantesca corporazione Edward Industries, che inizialmente ha curato malattie degenerative e risolto i problemi più comuni (fame, sete, criminalità) delle razze in via di sviluppo. Grazie a questa influenza, l'azienda si è schierata contro le democrazie, assumendo il controllo dell'umanità e dichiarando ufficialmente guerra a Dio. L'obiettivo di Edward era instaurare un'"Età dell'Oro", sopprimendo la fatalità e uccidendo la morte stessa.
                                        </p>
                                    </div>

                                    <div>
                                        <h4 className="text-white font-bold text-lg uppercase tracking-widest mb-3">4. Il Ritmo come Arma e la Metamorfosi delle Margherite</h4>
                                        <p>
                                            Nella sua guerra contro il divino, Edward ha scelto un'arma inaspettata: il ballo. Sostenendo che nel movimento si spezzano le catene del sacro ("non c'è Dio nel ritmo"), ha imposto la "danza universale" come nuova forma di spiritualità, diffondendo le onde sonore in ogni angolo del pianeta. Ha inoltre unificato l'universo imponendo la lingua terrestre come l'unica parlata in tutto il cosmo. Per chi si opponeva alla ribellione, aggrappandosi alle vecchie fedi, Edward non ha previsto spargimenti di sangue, ma una "gentile metamorfosi": gli oppositori venivano trasformati in margherite, destinati ad abbellire eternamente i prati della sua nuova utopia.
                                        </p>
                                    </div>

                                    <div>
                                        <h4 className="text-white font-bold text-lg uppercase tracking-widest mb-3">5. Il Collasso e l'Anarchia del "Dopo Tix"</h4>
                                        <p>
                                            Il conflitto su scala cosmica è durato 990 anni ed è culminato con la morte di Dio. Tuttavia, la vittoria ha un sapore amaro: immediatamente dopo l'uccisione del Creatore, Edward White, parvax e 60.000 soldati scelti sono scomparsi nel nulla. La promessa di un'epoca senza dolore non si è mai concretizzata e l'universo è precipitato in un incubo anarchico. La realtà sta mutando forma, collassando in un "fottuto cartone animato" invaso da glitch e creature ignote. Le tecnologie infallibili della Edward Industries funzionano a malapena, mentre quelle divine, senza più padroni, sono fuori controllo. In questo scenario disperato, il Generale del Sogno si è autoproclamato "Reggente del Cosmo" nel tentativo di arginare il caos, mentre l'universo è spartito tra mercenari e apostoli alla deriva.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </section>
            );
        };

        const KaossSection = () => {
            const [showConcept, setShowConcept] = useState(false);

            const episodes = [
                {
                    id: 4,
                    title: "La Guerra dei Conigli",
                    theme: "Chi ha rapito il Boogeyman?",
                    desc: "Guerra! Le Isole del Foglio sono assediate da una terribile battaglia, la Guerra dei Conigli. Nel mentre, hanno rapito l'Uomo Nero e ucciso Babbo Natale, e il diavolo continua a camminare per i sentieri della ragione, mutando la sua forma in quella del fanciullo. E poi, che altro? Radio Kaoss: una radio per una generazione che non stringe un cazzo di niente. Chi ha rapito il Boogeyman?  Guardate la puntata e lo scoprirete, io non lo so ancora.",
                    clipLabel: "Teaser Ep. 04",
                    fullVidUrl: null,
                    inLavorazione: true,
                    videos: ["4pKc-7TpGa4", "ST9RwbttmUM", "zbaqhWisKus"]
                },
                {
                    id: 3,
                    title: "Il Diavolo",
                    theme: "Satan rimembro diablos confermo",
                    desc: "Dio per il troppo imbarazzo ha deciso di lanciarsi dalla sua finestra. Il Diavolo, uscito dall'inferno, si è messo a vendere lampade per denti da latte.",
                    clipLabel: "Teaser Ep. 03",
                    fullVidUrl: "https://youtu.be/2Jwhzy_S8os",
                    videos: ["DSSlnXeicsQ", "TzRSjsjwbbY", "aSD5oB4C2k0"]
                },
                {
                    id: 2,
                    title: "Il Sottosuolo",
                    theme: "Generazione che non stringe un cazzo",
                    desc: "Dal sottosuolo delle isole del Foglio. Edward ha un crollo e dichiara guerra all'esistenza, diventando un 'cosmonauta depravato'. Sponsor: 'Latte Materno'.",
                    clipLabel: "Estratto Ep. 02",
                    fullVidUrl: "https://youtu.be/ixXZo5-G5jo?si=ynkaAO0ajJCJGuem",
                    videos: ["7Nyp5zsjTrs", "yHmR2vto5jY", "Xd2jEPdJ4EM"]
                },
                {
                    id: 1,
                    title: "Il Pozzo",
                    theme: "Il fallimento della cura del dolore",
                    desc: "Edward Faith e Charles trasmettono dal 'Pozzo'. Si discute di uccidere il fanciullo interiore mentre scorrono spot di 'Siclet Interattive' che causano attacchi di panico.",
                    clipLabel: "Estratto Ep. 01",
                    fullVidUrl: "https://youtu.be/Q5Rq2qlxAIA?si=Ln4TcbxrzVQRn79s",
                    videos: ["IA8NHwhZ0mE", "3wkQ1VnV9MQ", "pCd0wSDidAk"]
                }
            ];

            const puntata = (ep) => (
                                <div key={ep.id} className="grid md:grid-cols-12 gap-8 border-b border-neutral-800 pb-16 last:border-0">
                                    {/* Text Info */}
                                    <div className="md:col-span-5 flex flex-col justify-center">
                                        <div className="flex items-center gap-4 mb-4 flex-wrap">
                                            <span className="text-4xl font-bold text-neutral-800">0{ep.id}</span>
                                            <h3 className="text-2xl font-bold text-white uppercase">
                                                {ep.title}
                                            </h3>
                                            {ep.inLavorazione && (
                                                <span className="px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest bg-red-950/80 text-red-400 border border-red-800/60 rounded">
                                                    In Lavorazione
                                                </span>
                                            )}
                                        </div>
                                        {ep.theme && <p className="text-red-500 font-mono text-xs uppercase mb-4 tracking-wider">{ep.theme}</p>}
                                        <p className="riassunto text-neutral-400 mb-6 leading-relaxed">{ep.desc}</p>
                                        <button type="button" className="leggi md:hidden" onClick={(e) => { const p = e.currentTarget.previousElementSibling; p.classList.toggle('aperto'); e.currentTarget.textContent = p.classList.contains('aperto') ? 'chiudi' : 'leggi tutto'; }}>leggi tutto</button>
                                        {ep.inLavorazione || !ep.fullVidUrl ? (
                                            <div className="inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-wider text-neutral-300 bg-neutral-900 border border-red-900/40 px-3.5 py-2 w-fit">
                                                <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse"></span>
                                                <span>Guarda il corto completo: <span className="text-red-500 font-mono">In lavorazione</span></span>
                                            </div>
                                        ) : (
                                            <a href={ep.fullVidUrl} target="_blank" className="text-white text-xs font-bold uppercase hover:text-red-500 transition-colors flex items-center gap-2">
                                                Guarda il corto completo <Icons.ArrowRight className="w-3 h-3" />
                                            </a>
                                        )}
                                    </div>

                                    {/* Video Interface */}
                                    <div className="md:col-span-7">
                                        <div className="scorri grid grid-cols-2 gap-4 h-full">
                                            {/* We expect ep.videos to have up to 3 IDs. If not, fallback to placeholders */}
                                            <div className="col-span-2 aspect-[21/9]">
                                                <VideoPlaceholder
                                                    label={`${ep.clipLabel} - Parte 1`}
                                                    extraClass="w-full h-full"
                                                    videoId={ep.videos && ep.videos[0]}
                                                    inLavorazione={ep.inLavorazione}
                                                />
                                            </div>
                                            <div className="aspect-video">
                                                <VideoPlaceholder
                                                    label="Clip: Extra / Estratto"
                                                    extraClass="w-full h-full"
                                                    videoId={ep.videos && ep.videos[2]}
                                                    inLavorazione={ep.inLavorazione}
                                                />
                                            </div>
                                            <div className="aspect-video">
                                                <VideoPlaceholder
                                                    label="Clip: Spot"
                                                    extraClass="w-full h-full"
                                                    videoId={ep.videos && ep.videos[1]}
                                                    inLavorazione={ep.inLavorazione}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
            );

            return (
                <section id="kaoss" className="py-12 md:py-24 bg-neutral-950 border-t border-neutral-900 relative">
                    <Discesa n={4} />
                    <Soglia n={4} />
                    <RagnoFilo lato="sinistra" giu={210} ciclo={25} rit={14} />
                    <div className="absolute top-0 right-0 w-1/3 h-full bg-neutral-900/20 skew-x-12 pointer-events-none"></div>

                    <div className="max-w-7xl mx-auto px-6 relative z-10">
                        <div className="relative flex flex-col md:flex-row justify-between items-start md:items-end mb-16 gap-8 md:gap-0">
                            <Antenna />
                            <div className="w-full md:w-auto flex flex-col items-start text-left">
                                <span className="inline-block px-3 py-1 bg-red-600 text-black font-bold text-xs mb-4">SERIE DI CORTI</span>
                                <h2 className="section-title text-white mb-0">Radio<br />KaOsS</h2>
                                <button
                                    onClick={() => setShowConcept(true)}
                                    className="mt-6 text-sm font-bold text-white border-b border-red-600 hover:text-red-500 transition-colors uppercase tracking-widest pb-1 inline-block"
                                >
                                    Leggi il Concept Completo
                                </button>
                            </div>
                            <div className="text-left md:text-right max-w-md w-full md:w-auto flex flex-col items-start md:items-end">
                                <p className="text-neutral-400 italic">"Una radio per una generazione che non stringe un cazzo."</p>
                                <p className="text-neutral-500 text-sm mt-2">Conduttori: Edward Faith & Charles</p>
                            </div>
                        </div>

                        {/* Concept Modal */}
                        {showConcept && (
                            <div className="fixed inset-0 z-[60] bg-black/95 flex items-center justify-center p-4 backdrop-blur-md" onClick={() => setShowConcept(false)}>
                                <div className="bg-neutral-900 border border-neutral-800 w-full max-w-4xl max-h-[80vh] overflow-y-auto p-8 md:p-12 relative shadow-2xl" onClick={e => e.stopPropagation()}>
                                    <button
                                        onClick={() => setShowConcept(false)}
                                        className="absolute top-6 right-6 text-neutral-400 hover:text-white"
                                    >
                                        <Icons.X />
                                    </button>

                                    <h3 className="brand-font text-3xl text-white mb-8 border-b border-red-600 pb-4 inline-block">Radio KaOsS: Concept</h3>

                                    <div className="prose prose-invert prose-lg text-neutral-300 space-y-8 font-sans">
                                        <p className="text-red-600 font-mono text-xs uppercase tracking-[0.2em]">"Una radio per una generazione che non stringe un cazzo di niente"</p>
                                        <p>
                                            Io sono Emanuele Baccigalupi. Posso dirlo: è bello usare il mio vero nome. Da quando metto mano sulla tastiera o sulla penna, non mi sono mai definito con il mio nome. Questa è la prima volta che scrivo di me senza pensare di essere qualcun altro, senza sognare con i desideri di un vecchio corpo o di una rimembranza.
                                        </p>
                                        <p>
                                            Nel mio soggiorno ho scritto tanto. Ho vagato in posti scuri e volatili, dove la ragione si perde nel contorto meccanismo della veglia. Il mio stile è sempre stato un flusso di pensiero. Eppure, in un discorso che a volte fila poco, ho sempre cercato il senso per leggere me e il circostante. L'ho fatto piantandomi davanti allo specchio dell'ipocrisia della creazione, quella che nasconde pulsioni vere, volgari e privilegi. Penso che, pur avendo scritto tanto di me, non esista nulla: non ho mai pubblicato niente, a parte qualche cortometraggio e una radio chiamata Radio KaOsS.
                                        </p>
                                        <p>
                                            Oggi mi occupo di video, recitazione e performance dal vivo. Non mi sono mai reputato bravo, ma ammetto che è un bisogno esserlo. Se qualcuno me lo chiedesse in un contesto dove nessuno mi sente, cercherei di convincere che produco roba seria. Ma in realtà metto in scena fantasmi e farneticazioni passate. Cerco in quello che creo – disperatamente e senza meta – il senso che spinge un passo davanti all'altro, ma sono anche ottuso e credo di aver smarrito quel senso in un passato che non ricordo.
                                        </p>
                                        <p>
                                            Da piccolo scrivevo cose più interessanti, perché non ero ancora stato addomesticato dal pensiero di non copiare. Copiavo deliberatamente ciò che vedevo, trasformavo la veglia e il visto in qualcosa che mi calzasse a pennello. Oggi ho paure e consapevolezze, e non mi sento più brillante come allora.
                                        </p>
                                        <p>
                                            Definiamo cosa sia "essere brillante". Per me è brillante ciò che si crea senza necessità di voler essere visto, ciò che si ricerca nella pura paralisi del giudizio. È la visione del proprio microcosmo che, dipinto di cose esterne, si muove dentro e fuori, colora una realtà e crea dal nulla il senso. Fino a stupire persino se stessi. Diventando inevitabilmente una lucciola tra le lucciole.
                                        </p>
                                        <p>
                                            Non ho mai reso pubblico quel mondo. Per imbarazzo, o perché crescendo ho capito che certe cose devono restare private. Ma è giunto il momento di regalare a me stesso la visione di un passato ingenuo. Io e io lo scriveremo a due mani, passo dopo passo. Voglio guardare con occhi nuovi il mondo osservato da chi abitava il corpo prima di me, e tornare ad apprezzare quello che ho cancellato per sopravvivere.
                                        </p>
                                        <p>
                                            L'abitante del corpo prima di me si chiamava Edward Faith. Era lo scrittore e aveva in affitto il mondo del foglio. La sera tornerà e regalerà un respiro a chi si è dimenticato. Un dolce arrivederci, per poi proseguire il cammino.
                                        </p>
                                        <p>
                                            Le luci delle città sono ancora accese. Forse ho bisogno di una riverniciata – di cambiare, di trasformare questo lento passaggio. Credo che la vita sia passaggio. Anche se non credo nell'aldilà, credo che questo sia un segmento. Una passeggiata nel buio fatta, per tutti noi, per il gusto di passeggiare. Sperando ogni giorno di non morire. Sperando che qualcosa di sconosciuto calpesti il sentiero dietro di noi.
                                        </p>
                                        <p>
                                            Perché davanti l'incertezza rende le strade del mondo più buie dell'oscurità alle nostre spalle. Ma almeno dietro di me vedo oscurità. Non buio.
                                        </p>
                                        <p>
                                            Edward era un camminatore del nulla. Lanciava sassi al di là del selciato per farsi sbranare dalle cose che abitano le cose, dalle oscure essenze di cui la realtà è ancora pregna. Essenze che uscivano come zampilli da un fuoco chiamato il diabolico. Il futuro per Edward era destinato a essere un diabolico volo, uno scontro con tutte le cose. Aveva paura di ferire i sassi, di spaventare i lupi, di farsi trovare con le mani sporche. Sporche di una colpa che trascende la nostra specie: la colpa di essere vivi e non sapere che fare. La colpa di occupare uno spazio, rubando ossigeno a cose più preziose di lui. Edward era un coniglio spaventato dal mondo e dall'ordine delle cose. Una preda che per natura doveva essere sbranata ma che i predatori inspiegabilmente scansavano. Così viveva galleggiando.
                                        </p>
                                        <p>
                                            Edward era un'identità di passaggio, e lo sapeva.
                                        </p>
                                        <p>
                                            Prima di lui il fanciullo regnava incontrastato per le terre della fantasia. Lui sì che era in gamba. Lui sapeva occupare lo spazio. Edward conosceva le isole del foglio ma aveva smesso di andarci. Aveva dimenticato cosa significa camminare per le terre della fantasia, e delegava a un'antica essenza del corpo chiamata Charles – uno dei primi personaggi, il più grande amico del fanciullo. Charles aveva un trucco slavato da pagliaccio sulla faccia e un cappuccio nero che gli copriva il volto. Lui sapeva essere gentile, ma era anche una grande piaga. Parlava in maniera volgare e si rivolgeva a tutti con bassotti del cazzo. Era diventato più energico e compiacente di Edward. Edward sosteneva che anche i conigli hanno le ali e anche gli angeli pisciano in piedi. Charles regolarmente lo riportava con i piedi per terra: un roditore mangia carote ed erba, e Edward doveva farsi un clistere di cemento per almeno potersi sedere una volta per tutte e ammettere di essere affetto da una patologia grave chiamata culo pesante.
                                        </p>
                                        <p>
                                            Lo so: fa ridere. O forse anche un po' paura. Perché Charles, pur descritto come un amico immaginario, esiste davvero. Oggi, nel momento in cui scrivo, è vivo ed è in ottima forma. Ha preso il controllo dei microfoni e sta gestendo Radio KaOsS.
                                        </p>
                                        <p>
                                            So che tutto questo sembra assurdo. Ma è un'enorme premessa per presentare un mondo ancora più assurdo. Un mondo che non ha mai visto un'epoca dell'oro, anzi si è creato già da subito nella terra e nel fango. Un mondo allergico alle fiabe, che inevitabilmente ha partorito solo fiabe. Una vitale ricerca di senso. Il senso che spinge tutti gli esseri al giorno dopo. Il senso che guida le stelle. Il senso che permette di vedere i conigli volare, gli angeli pisciare sulla terra.
                                        </p>
                                        <p>
                                            La sera tornerà. Per me, per Edward, per Charles, per il fanciullo che fui e non ricordo più. Non sarà un lieto fine. Sarà solo un arrivederci – il tempo di capire che camminare nel buio non è la stessa cosa che camminare nell'oscurità.
                                        </p>
                                        <p>
                                            Perché dietro di me vedo oscurità, e non buio.
                                        </p>
                                        <p>
                                            Buona sera. Emanuele Baccigalupi.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* l'ultima puntata in primo piano; l'archivio si allarga con la manovella */}
                        <div className="space-y-16">
                            {episodes.slice(0, 1).map(puntata)}
                        </div>
                        <Espandi id="kaoss-archivio" chiuso="archivio completo · espandi" aperto="richiudi l'archivio">
                            <div className="space-y-16 pt-2">
                                {episodes.slice(1).map(puntata)}
                            </div>
                        </Espandi>
                    </div>
                </section>
            );
        };



        const InterattivoSection = () => {
            const lazyGifRef = (gifUrl, colorFilter) => {
                const ref = React.useRef(null);
                const [loaded, setLoaded] = React.useState(false);
                React.useEffect(() => {
                    const el = ref.current;
                    if (!el) return;
                    const obs = new IntersectionObserver(([entry]) => {
                        if (entry.isIntersecting) {
                            setLoaded(true);
                            obs.disconnect();
                        }
                    }, { rootMargin: '100px' });
                    obs.observe(el);
                    return () => obs.disconnect();
                }, []);
                return { ref, style: loaded ? { backgroundImage: `url('${gifUrl}')`, ...(colorFilter ? { filter: colorFilter } : {}) } : {} };
            };

            const r1 = lazyGifRef('RadioKaoSs/giff/1.gif', null);
            const r2 = lazyGifRef('giff-presentazione/bg.webp', 'sepia(0.8) saturate(2) hue-rotate(100deg) brightness(0.6) contrast(1.2)');
            const r3 = lazyGifRef('lucidus/copertina-2.gif', null);
            const r4 = lazyGifRef('simbolo/player.gif/lv_0_20250613181641.gif', null);
            const r5 = lazyGifRef('eyes-in-the-sky/bg.gif', null);

            return (
                <section id="interattivo" className="relative py-12 md:py-24 bg-black border-t border-neutral-900">
                    <Discesa n={5} />
                    <Soglia n={5} />
                    <div className="max-w-7xl mx-auto px-6">
                        <h2 className="brand-font text-3xl md:text-5xl text-white mb-2 text-center">
                            Interattivo
                        </h2>

                        <div className="flex justify-center mb-12 px-6">
                            <div className="inline-flex items-center gap-3 bg-neutral-900 border border-neutral-800 rounded-full px-6 py-2 text-center">
                                <div className="flex gap-2 text-red-500">
                                    <Icons.Monitor className="w-4 h-4" />
                                    <Icons.Camera className="w-4 h-4" />
                                    <Icons.Music className="w-4 h-4" />
                                </div>
                                <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                                    Esperienza Audio & Webcam • Su mobile ruotare il dispositivo
                                </span>
                            </div>
                        </div>

                        <ArchivesRabbit />

                        {/* tutti i giochi su una linea (computer) o due (tablet: 4 + 3);
                            le righe incomplete restano centrate */}
                        {/* i giochi su due livelli, come le piattaforme di un gioco 2D: il primo si vede,
                            il secondo si allarga con la manovella. Sull'asse cammina un omino, un altro tira la leva */}
                        <div className="livello">
                            <div className="giochi-fila">

                                {/* Anche i conigli hanno le ali — Subconscio (primo) */}
                                <div
                                    onClick={() => triggerSubconsciousEffect(() => window.location.href = 'subconscio/subconscio.html')}
                                    className="group block bg-neutral-900 border border-neutral-800 p-1 hover:border-white/25 hover:bg-neutral-800 transition-all duration-300 cursor-pointer relative overflow-hidden"
                                >
                                    <div className="aspect-[4/3] bg-gradient-to-b from-neutral-950 via-neutral-900 to-black border border-neutral-800/80 relative overflow-hidden mb-2.5 flex items-center justify-center group-hover:border-red-900/50 transition-colors">
                                        <div className="absolute inset-0 bg-red-950/20 opacity-60 group-hover:opacity-100 transition-opacity"></div>
                                        <span className="brand-font text-5xl sm:text-6xl font-bold leading-none text-red-600 select-none group-hover:scale-125 transition-transform duration-300 drop-shadow-[0_0_18px_rgba(220,38,38,0.6)] relative z-10" role="img" aria-label="Subconscio">🧠</span>
                                    </div>
                                    <div className="px-3 pb-3">
                                        <h3 className="text-sm font-bold text-white mb-0.5 tracking-wide">Subconscio</h3>
                                        <p className="text-neutral-500 text-[10px] leading-tight font-mono uppercase">Anche i conilgi hanno le ali</p>
                                    </div>
                                </div>

                                {/* RaDiO KaOsS Live */}
                                <a href="RadioKaoSs/index.html" target="_blank" className="group block bg-neutral-900 border border-red-900/40 p-1 hover:bg-red-950/20 transition-all duration-300">
                                    <div className="aspect-[4/3] bg-black relative overflow-hidden mb-2.5">
                                        <div className="absolute inset-0 bg-red-900/20 flex items-center justify-center text-red-500 group-hover:text-red-400 transition-colors">
                                            <Icons.Radio />
                                        </div>
                                        <div ref={r1.ref} className="absolute inset-0 bg-cover bg-center opacity-40 group-hover:opacity-60 transition-opacity" style={r1.style}></div>
                                        <div className="absolute top-2 right-2 bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 uppercase tracking-wider animate-pulse">● LIVE</div>
                                    </div>
                                    <div className="px-3 pb-3">
                                        <h3 className="text-sm font-bold text-red-500 mb-0.5 tracking-wide">RaDiO KaOsS</h3>
                                        <p className="text-neutral-500 text-[10px] leading-tight font-mono uppercase">RaDiO KaOsS live.</p>
                                    </div>
                                </a>

                                {/* Lucidus */}
                                <a href="lucidus/index.html" target="_blank" className="group block bg-neutral-900 border border-neutral-800 p-1 hover:bg-neutral-800 transition-all duration-300">
                                    <div className="aspect-[4/3] bg-black relative overflow-hidden mb-2.5">
                                        <div className="absolute inset-0 bg-neutral-800 flex items-center justify-center text-neutral-600 group-hover:text-white transition-colors">
                                            <Icons.Code />
                                        </div>
                                        <div ref={r3.ref} className="absolute inset-0 bg-cover bg-center opacity-40 group-hover:opacity-60 transition-opacity" style={r3.style}></div>
                                    </div>
                                    <div className="px-3 pb-3">
                                        <h3 className="text-sm font-bold text-white mb-0.5 tracking-wide">Lucidus</h3>
                                        <p className="text-neutral-500 text-[10px] leading-tight font-mono uppercase">un sito di lampade promosso da lucidus, converti i tuoi soldi in denti da latte.</p>
                                    </div>
                                </a>

                                {/* Sandpay - Guerre Passate */}
                                <a href="sandpay/index.html" target="_blank" className="group block bg-neutral-900 border border-neutral-800 p-1 hover:border-emerald-800/40 hover:bg-neutral-800 transition-all duration-300">
                                    <div className="aspect-[4/3] bg-black relative overflow-hidden mb-2.5">
                                        <div className="absolute inset-0 bg-neutral-800 flex items-center justify-center text-neutral-600 group-hover:text-emerald-800 transition-colors">
                                            <Icons.Gamepad />
                                        </div>
                                        <div ref={r2.ref} className="absolute inset-0 bg-cover bg-center opacity-40 group-hover:opacity-60 transition-opacity" style={r2.style}></div>
                                    </div>
                                    <div className="px-3 pb-3">
                                        <h3 className="text-sm font-bold text-white mb-0.5 tracking-wide">Sandpay</h3>
                                        <p className="text-emerald-800 text-[10px] leading-tight font-mono uppercase font-semibold">Guerre passate</p>
                                    </div>
                                </a>
                            </div>
                            <div className="asse" aria-hidden="true"><Corsia cast={['coniglio', 'mangia', 'valigia', 'ragno']} /><Leva left="64%" /></div>
                        </div>
                        <Espandi id="codice-livelli" chiuso="esplora gli altri livelli" aperto="richiudi">
                            <div className="livello pt-2">
                                <div className="giochi-fila">
                                    {/* Simbolo */}
                                    <a href="simbolo/index.html" target="_blank" className="group block bg-neutral-900 border border-neutral-800 p-1 hover:bg-neutral-800 transition-all duration-300">
                                        <div className="aspect-[4/3] bg-black relative overflow-hidden mb-2.5">
                                            <div className="absolute inset-0 bg-neutral-800 flex items-center justify-center text-neutral-600 group-hover:text-white transition-colors">
                                                <Icons.Gamepad />
                                            </div>
                                            <div ref={r4.ref} className="absolute inset-0 bg-cover bg-center opacity-40 group-hover:opacity-60 transition-opacity" style={r4.style}></div>
                                        </div>
                                        <div className="px-3 pb-3">
                                            <h3 className="text-sm font-bold text-white mb-0.5 tracking-wide">Simbolo</h3>
                                            <p className="text-neutral-500 text-[10px] leading-tight font-mono uppercase">muovi la testa e scappa dai simboli. muoviti e non inciampare nel mondo</p>
                                        </div>
                                    </a>

                                    {/* Eyes in the Sky (ultimo) */}
                                    <a href="eyes-in-the-sky/index.html" target="_blank" className="group block bg-neutral-900 border border-neutral-800 p-1 hover:bg-neutral-800 transition-all duration-300">
                                        <div className="aspect-[4/3] bg-black relative overflow-hidden mb-2.5">
                                            <div className="absolute inset-0 bg-neutral-800 flex items-center justify-center text-neutral-600 group-hover:text-white transition-colors">
                                                <Icons.Gamepad />
                                            </div>
                                            <div ref={r5.ref} className="absolute inset-0 bg-cover bg-center opacity-40 group-hover:opacity-60 transition-opacity" style={r5.style}></div>
                                        </div>
                                        <div className="px-3 pb-3">
                                            <h3 className="text-sm font-bold text-white mb-0.5 tracking-wide">Eyes in the Sky</h3>
                                            <p className="text-neutral-500 text-[10px] leading-tight font-mono uppercase">scappa dai bulbi oculari astroanuta! altriemnti ti prenderanno.</p>
                                        </div>
                                    </a>

                                    {/* ? — installazione: proiezione + tablet */}
                                    <a href="punto-interrogativo/index.html?mode=display&layout=split" target="_blank" className="group block bg-neutral-900 border border-neutral-800 p-1 hover:border-white/25 hover:bg-neutral-800 transition-all duration-300">
                                        <div className="aspect-[4/3] bg-black relative overflow-hidden mb-2.5 flex items-center justify-center">
                                            <span className="text-6xl sm:text-7xl leading-none text-white select-none group-hover:scale-110 transition-transform duration-300" style={{ fontFamily: "Georgia, 'Times New Roman', serif" }} role="img" aria-label="Punto interrogativo">?</span>
                                        </div>
                                        <div className="px-3 pb-3">
                                            <h3 className="text-sm font-bold text-white mb-0.5 tracking-wide">?</h3>
                                            <p className="text-neutral-500 text-[10px] leading-tight font-mono uppercase">tocca il punto di domanda dal telefono: ogni parola disegna la solitudine.</p>
                                        </div>
                                    </a>
                                </div>
                                <div className="asse" aria-hidden="true"><Corsia cast={['pinguino', 'cammina', 'lumaca']} salta /><Leva left="16%" /></div>
                            </div>
                        </Espandi>
                    </div>
                </section>
            );
        };

        /* ---- le canzoni: una fila sola ------------------------------
           La scaletta è quella della stazione (museo/radio-fila.js), la
           stessa che suona nella radio in basso a sinistra: ventidue
           pezzi, un titolo per pezzo. Se un giorno se ne aggiunge uno,
           si aggiunge là — e compare qui, senza due liste da tenere
           allineate a mano. La copia qui sotto serve solo se quel file
           non si carica: a quel punto meglio la fila vecchia che niente */
        const audioFiles = (window.MUSEO && MUSEO.FILA && MUSEO.FILA.list)
            ? MUSEO.FILA.list()
            : [
                { title: "La fantasia", url: "RadioKaoSs/canzoni/La fantasia.mp3" },
                { title: "Nadia", url: "RadioKaoSs/canzoni/Nadia.mp3" },
                { title: "Ughi bughi bughi", url: "RadioKaoSs/canzoni/Ughi bughi bughi.mp3" },
                { title: "Charles", url: "RadioKaoSs/canzoni/charles.mp3" },
                { title: "Corre il coniglio", url: "RadioKaoSs/canzoni/corre il coniglio.mpeg" },
                { title: "Destino formicaio", url: "RadioKaoSs/canzoni/destino formicaio.MP3" },
                { title: "Destino sgarbato", url: "RadioKaoSs/canzoni/destino sgarbato.mpeg" },
                { title: "Diabolicus", url: "RadioKaoSs/canzoni/diabolicus.mp3" },
                { title: "Dio", url: "RadioKaoSs/canzoni/dio.mpeg" },
                { title: "Dove il tramonto brucia", url: "RadioKaoSs/canzoni/dove il tramonto brucia.mpeg" },
                { title: "E ritorna il giorno", url: "RadioKaoSs/canzoni/e ritorna il giorno.mpeg" },
                { title: "Fine del mondo", url: "RadioKaoSs/canzoni/fine del mondo.mp3" },
                { title: "Icaro", url: "RadioKaoSs/canzoni/icaro.mpeg" },
                { title: "Mortem", url: "RadioKaoSs/canzoni/mortem.MP3" },
                { title: "Non voglio", url: "RadioKaoSs/canzoni/non voglio.mpeg" },
                { title: "Oggi non resto", url: "RadioKaoSs/canzoni/oggi non resto.mp3" },
                { title: "Passami la cartapesta", url: "RadioKaoSs/canzoni/passami la cartapesta.mp3" },
                { title: "Per un tempo futuro", url: "RadioKaoSs/canzoni/per un tempo futuro.mpeg" },
                { title: "Sarà", url: "RadioKaoSs/canzoni/sarà.mp3" },
                { title: "Satan", url: "RadioKaoSs/canzoni/satan.MP3" },
                { title: "Sei sicura", url: "RadioKaoSs/canzoni/sei sicura.MP3" }
            ];

        /* ---- la fila: solo canzoni ----------------------------------
           Gli spot non stanno più qui. La fila è quella che è: le
           canzoni, nell'ordine in cui sono state scritte, senza
           pubblicità in mezzo. */
        const radioSlots = audioFiles;

        /* ---- una radio sola, in fila --------------------------------
           Le canzoni non sono venti lettori indipendenti: sono una
           scaletta, e la scaletta la tiene questo registro — così una
           che finisce sa chi è la prossima. Play e pausa non ricaricano
           niente: `src` non si tocca mai, `currentTime` nemmeno. Il
           pezzo resta fermo dov'è e riparte da quel secondo. */
        const radioRow = { cards: [], playing: -1 };

        const AudioTrack = ({ title, url, index }) => {
            const [isPlaying, setIsPlaying] = useState(false);
            const [showPlayer, setShowPlayer] = useState(false);
            const [currentTime, setCurrentTime] = useState(0);
            const [duration, setDuration] = useState(0);
            const audioRef = React.useRef(null);
            const progressRef = React.useRef(null);

            /* far suonare questa: la radio è una sola, quindi le altre
               si mettono in pausa — ferme dov'erano, non azzerate */
            const play = React.useCallback(() => {
                const a = audioRef.current;
                if (!a) return;
                /* e se in basso a sinistra sta suonando la stazione, si
                   spegne lei: due musiche insieme non sono un mix */
                if (window.MUSEO && MUSEO.RADIO && (MUSEO.RADIO.on || MUSEO.RADIO.armato)) {
                    MUSEO.RADIO.stop();
                }
                radioRow.cards.forEach((c, i) => {
                    if (i !== index && c && c.pausa) c.pausa();
                });
                radioRow.playing = index;
                const p = a.play();
                if (p && p.catch) p.catch(() => { /* niente gesto: resta ferma */ });
            }, [index]);

            const togglePlay = () => {
                if (!audioRef.current) return;
                if (!showPlayer) {
                    setShowPlayer(true);
                    play();
                } else if (isPlaying) {
                    audioRef.current.pause();
                } else {
                    play(); /* riprende da dove era: nessun ricaricamento */
                }
            };

            const handleStop = (e) => {
                e.stopPropagation();
                if (audioRef.current) {
                    audioRef.current.pause();
                    audioRef.current.currentTime = 0;
                    setIsPlaying(false);
                    setShowPlayer(false);
                    setCurrentTime(0);
                    radioRow.playing = -1;
                }
            };

            const formatTime = (time) => {
                if (isNaN(time)) return "0:00";
                const mins = Math.floor(time / 60);
                const secs = Math.floor(time % 60);
                return `${mins}:${secs.toString().padStart(2, '0')}`;
            };

            const handleSeek = (e) => {
                e.stopPropagation();
                if (!audioRef.current || !progressRef.current) return;
                const rect = progressRef.current.getBoundingClientRect();
                const clientX = e.touches && e.touches[0] ? e.touches[0].clientX : (e.clientX || 0);
                const pos = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
                audioRef.current.currentTime = pos * audioRef.current.duration;
            };

            useEffect(() => {
                const audio = audioRef.current;
                if (!audio) return;

                const onPlay = () => setIsPlaying(true);
                const onPause = () => setIsPlaying(false);
                const onEnded = () => {
                    setIsPlaying(false);
                    /* finita: parte la successiva della fila. Dopo
                       l'ultima si torna alla prima, e il giro non si
                       ferma finché qualcuno non lo ferma */
                    const next = radioRow.cards[(index + 1) % radioSlots.length];
                    if (next && next.play) next.play();
                };
                const onTimeUpdate = () => setCurrentTime(audio.currentTime);
                const onLoadedMetadata = () => setDuration(audio.duration);

                audio.addEventListener('play', onPlay);
                audio.addEventListener('pause', onPause);
                audio.addEventListener('ended', onEnded);
                audio.addEventListener('timeupdate', onTimeUpdate);
                audio.addEventListener('loadedmetadata', onLoadedMetadata);

                if (audio.readyState > 0) {
                    setDuration(audio.duration);
                }

                return () => {
                    audio.removeEventListener('play', onPlay);
                    audio.removeEventListener('pause', onPause);
                    audio.removeEventListener('ended', onEnded);
                    audio.removeEventListener('timeupdate', onTimeUpdate);
                    audio.removeEventListener('loadedmetadata', onLoadedMetadata);
                };
            }, []);

            /* il posto in fila: chi arriva in fondo chiama il prossimo
               di qui, anche se il suo lettore è un altro */
            useEffect(() => {
                radioRow.cards[index] = {
                    play: () => { setShowPlayer(true); play(); },
                    pausa: () => {
                        const a = audioRef.current;
                        if (a && !a.paused) a.pause();
                    }
                };
                return () => {
                    radioRow.cards[index] = null;
                    if (radioRow.playing === index) radioRow.playing = -1;
                };
            }, [index, play]);

            return (
                <div
                    className="flex flex-col bg-black border border-neutral-800 hover:border-white transition-colors cursor-pointer group p-4"
                    onClick={!showPlayer ? togglePlay : undefined}
                >
                    <div className="flex items-center gap-4">
                        <button
                            onClick={(e) => { e.stopPropagation(); togglePlay(); }}
                            className="w-10 h-10 shrink-0 bg-neutral-900 flex items-center justify-center text-red-600 group-hover:bg-red-600 group-hover:text-white transition-colors rounded-full"
                        >
                            {isPlaying ? <Icons.Pause className="w-4 h-4 fill-current" /> : <Icons.Play className="w-4 h-4 fill-current" />}
                        </button>
                        <div className="flex-1 min-w-0">
                            <h4 className="text-white font-bold text-sm truncate" title={title}>{title}</h4>
                            <p className="text-xs truncate text-neutral-500">
                                Audio Track
                            </p>
                        </div>
                        {showPlayer && (
                            <button
                                onClick={handleStop}
                                title="Stop"
                                className="w-8 h-8 shrink-0 bg-neutral-900 flex items-center justify-center text-neutral-400 hover:bg-neutral-800 hover:text-white transition-colors rounded-full"
                            >
                                <Icons.Square className="w-3 h-3 fill-current" />
                            </button>
                        )}
                    </div>

                    {showPlayer && (
                        <div className="mt-4 pt-4 border-t border-neutral-800 flex flex-col gap-2" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-between text-[10px] font-mono text-neutral-500 px-1">
                                <span>{formatTime(currentTime)}</span>
                                <span>{formatTime(duration)}</span>
                            </div>
                            <div
                                ref={progressRef}
                                className="w-full py-3 -my-2 flex items-center cursor-pointer select-none touch-none"
                                onClick={handleSeek}
                                onTouchMove={handleSeek}
                            >
                                <div className="w-full h-2 bg-neutral-900 rounded-full overflow-hidden relative">
                                    <div
                                        className="absolute top-0 left-0 h-full bg-red-600 pointer-events-none"
                                        style={{ width: `${(currentTime / (duration || 1)) * 100}%` }}
                                    ></div>
                                </div>
                            </div>
                        </div>
                    )}
                    <audio ref={audioRef} src={url} preload="none" className="hidden" />
                </div>
            );
        };

        const MaterialsSection = () => (
            <section id="materials" className="relative py-12 md:py-24 bg-neutral-950 border-t border-neutral-900">
                <Discesa n={6} />
                <Soglia n={6} />
                <RagnoFilo giu={230} ciclo={21} rit={11} />
                <RagnoFilo lato="sinistra" giu={120} ciclo={27} rit={2} top={900} />
                <div className="max-w-7xl mx-auto px-6">
                    <h2 className="brand-font text-3xl text-white mb-12">Archivio <span className="text-neutral-600">materiali</span></h2>

                    {/* Cortometraggi */}
                    <div className="mb-20">
                        <h3 className="text-xl text-white font-bold mb-8 flex items-center gap-3 border-b border-white/10 pb-4">
                            <Icons.Film className="text-red-600 w-6 h-6" />
                            <span className="uppercase tracking-widest">Cortometraggi</span>
                        </h3>
                        <div className="relative">
                        <Corsia cast={['trascina', 'ragno']} zona="destra" />
                        <div className="corti-fila scorri">
                            <div className="bg-black border border-neutral-800 p-4 hover:border-red-600/50 transition-colors group">
                                <div className="aspect-video mb-4 relative overflow-hidden">
                                    <VideoPlaceholder label="Radio KaOsS !!!!" extraClass="w-full h-full" videoId={null} inLavorazione={true} />
                                </div>
                                <div className="flex items-center justify-between">
                                    <h4 className="text-white font-bold text-lg">Radio KaOsS !!!!</h4>
                                    <span className="text-[10px] text-red-400 font-mono uppercase bg-red-950/60 border border-red-900/40 px-1.5 py-0.5 rounded">In lavorazione</span>
                                </div>
                                <p className="text-neutral-500 text-sm">Episodio 4</p>
                            </div>
                            <div className="bg-black border border-neutral-800 p-4 hover:border-red-600/50 transition-colors group">
                                <div className="aspect-video mb-4 relative overflow-hidden">
                                    <VideoPlaceholder label="Radio KaOsS !!!" extraClass="w-full h-full" videoId="2Jwhzy_S8os" />
                                </div>
                                <h4 className="text-white font-bold text-lg">Radio KaOsS !!!</h4>
                                <p className="text-neutral-500 text-sm">Episodio 3</p>
                            </div>
                            <div className="bg-black border border-neutral-800 p-4 hover:border-red-600/50 transition-colors group">
                                <div className="aspect-video mb-4 relative overflow-hidden">
                                    <VideoPlaceholder label="Radio KaOsS !!" extraClass="w-full h-full" videoId="ixXZo5-G5jo" />
                                </div>
                                <h4 className="text-white font-bold text-lg">Radio KaOsS !!</h4>
                                <p className="text-neutral-500 text-sm">Episodio 2</p>
                            </div>
                            <div className="bg-black border border-neutral-800 p-4 hover:border-red-600/50 transition-colors group">
                                <div className="aspect-video mb-4 relative overflow-hidden">
                                    <VideoPlaceholder label="Radio KaOsS !" extraClass="w-full h-full" videoId="Q5Rq2qlxAIA" />
                                </div>
                                <h4 className="text-white font-bold text-lg">Radio KaOsS !</h4>
                                <p className="text-neutral-500 text-sm">Episodio 1</p>
                            </div>
                            <div className="bg-black border border-neutral-800 p-4 hover:border-red-600/50 transition-colors group">
                                <div className="aspect-video mb-4 relative overflow-hidden">
                                    <VideoPlaceholder label="Memorie del Cosmo" extraClass="w-full h-full" videoId="kdEGkCbDpNo" />
                                </div>
                                <h4 className="text-white font-bold text-lg">Memorie del Cosmo</h4>
                                <p className="text-neutral-500 text-sm">Cortometraggio Completo</p>
                            </div>
                        </div>
                        </div>
                    </div>

                    {/* Canzoni */}
                    <div>
                        <h3 className="text-xl text-white font-bold mb-3 flex items-center gap-3 border-b border-white/10 pb-4">
                            <Icons.Music className="text-red-600 w-6 h-6" />
                            <span className="uppercase tracking-widest">Canzoni & Audio</span>
                            {/* il posto del ◉ della radio: lo riempie
                                museo/radio-schermo.js (data-ancora), e
                                sta di fianco al titolo come un tasto
                                dell'impianto */}
                            <span id="radioPosto"></span>
                        </h3>
                        <p className="text-neutral-500 text-xs font-mono uppercase tracking-wider mb-8">
                            venti canzoni in una fila sola: play e pausa fermano il pezzo dov'è, e quando finisce parte il successivo — dopo l'ultima si ricomincia dalla prima, senza fermarsi
                        </p>
                        {/* 22 canzoni: due colonne = undici righe piene, nessuna rimane sola */}
                        <div className="canzoni grid md:grid-cols-2 gap-4">
                            {radioSlots.map((track, idx) => (
                                <AudioTrack key={idx} title={track.title} url={track.url} index={idx} />
                            ))}
                        </div>
                        <button type="button" className="leggi" onClick={(e) => { const g = e.currentTarget.previousElementSibling; g.classList.toggle('tutte'); e.currentTarget.textContent = g.classList.contains('tutte') ? 'meno canzoni' : 'tutte le ' + radioSlots.length + ' canzoni'; }}>tutte le {radioSlots.length} canzoni</button>
                    </div>

                    {/* Pubblicità e Sponsor */}
                    <div className="mt-20">
                        <h3 className="text-xl text-white font-bold mb-4 flex items-center gap-3 border-b border-white/10 pb-4">
                            <Icons.Monitor className="text-red-600 w-6 h-6" />
                            <span className="uppercase tracking-widest">Pubblicità & Sponsor</span>
                        </h3>
                        <p className="text-neutral-400 mb-8 italic">dal pozzo dove emerge Radio kaosS: gli sponsor e pubblicità intrusive</p>

                        <Espandi id="sponsor-tutti" chiuso="dal pozzo · espandi" aperto="richiudi il pozzo">
                        <div className="corti-fila scorri">
                            <div className="bg-black border border-neutral-800 p-4 hover:border-red-600/50 transition-colors group">
                                <div className="aspect-video mb-4 relative overflow-hidden">
                                    <VideoPlaceholder label="lucidus news" extraClass="w-full h-full" videoId="HazCE6VEUZg" />
                                </div>
                                <h4 className="text-white font-bold text-lg">lucidus news</h4>
                                <p className="text-neutral-500 text-sm">una luce che ti è amica!</p>
                            </div>

                            <div className="bg-black border border-neutral-800 p-4 hover:border-red-600/50 transition-colors group">
                                <div className="aspect-video mb-4 relative overflow-hidden">
                                    <VideoPlaceholder label="lucidus" extraClass="w-full h-full" videoId="idShNGihgTo" />
                                </div>
                                <h4 className="text-white font-bold text-lg">lucidus</h4>
                                <p className="text-neutral-500 text-sm">una luce che se ne fotte della realtà</p>
                            </div>

                            <div className="bg-black border border-neutral-800 p-4 hover:border-red-600/50 transition-colors group">
                                <div className="aspect-video mb-4 relative overflow-hidden">
                                    <VideoPlaceholder label="Bici Interattiva" extraClass="w-full h-full" videoId="3wkQ1VnV9MQ" />
                                </div>
                                <h4 className="text-white font-bold text-lg">Bici Interattiva</h4>
                                <p className="text-neutral-500 text-sm">Per Roditori</p>
                            </div>

                            <div className="bg-black border border-neutral-800 p-4 hover:border-red-600/50 transition-colors group">
                                <div className="aspect-video mb-4 relative overflow-hidden">
                                    <VideoPlaceholder label="Spedizione su Venere" extraClass="w-full h-full" videoId="sTxUuiy72gg" />
                                </div>
                                <h4 className="text-white font-bold text-lg">Spedizione su Venere</h4>
                                <p className="text-neutral-500 text-sm">Viaggi Interplanetari</p>
                            </div>

                            <div className="bg-black border border-neutral-800 p-4 hover:border-red-600/50 transition-colors group">
                                <div className="aspect-video mb-4 relative overflow-hidden">
                                    <VideoPlaceholder label="Clinica Uccidi il Ricordo" extraClass="w-full h-full" videoId="JssRfsHdp7E" />
                                </div>
                                <h4 className="text-white font-bold text-lg">Clinica Uccidi il Ricordo</h4>
                                <p className="text-neutral-500 text-sm">Servizio Sanitario</p>
                            </div>

                            <div className="bg-black border border-neutral-800 p-4 hover:border-red-600/50 transition-colors group">
                                <div className="aspect-video mb-4 relative overflow-hidden">
                                    <VideoPlaceholder label="Purify" extraClass="w-full h-full" videoId="gooO59AD_rs" />
                                </div>
                                <h4 className="text-white font-bold text-lg">Purify</h4>
                                <p className="text-neutral-500 text-sm">Sponsor Ufficiale</p>
                            </div>

                            <div className="bg-black border border-neutral-800 p-4 hover:border-red-600/50 transition-colors group">
                                <div className="aspect-video mb-4 relative overflow-hidden">
                                    <VideoPlaceholder label="Latte Materno" extraClass="w-full h-full" videoId="pSX-55V5WDs" />
                                </div>
                                <h4 className="text-white font-bold text-lg">Latte Materno</h4>
                                <p className="text-neutral-500 text-sm">Sponsor Ufficiale</p>
                            </div>
                        </div>
                        </Espandi>
                    </div>
                </div>
            </section>
        );

        const BioSection = () => {


            return (
                <section id="bio" className="relative py-12 md:py-24 bg-black border-t border-neutral-900">
                    <Discesa n={7} />
                    <Soglia n={7} />
                    <RagnoFilo giu={140} ciclo={15} rit={8} />
                    <div className="max-w-6xl mx-auto px-6">
                        <div className="flex flex-col md:flex-row gap-12 items-start mb-24">
                            {/* Image Column - Smaller and Square */}
                            <div className="w-full md:w-auto flex justify-center md:justify-start shrink-0">
                                <div className="relative">
                                <CarrucolaBio />
                                <div className="w-64 h-64 aspect-square overflow-hidden bg-neutral-900 border border-neutral-800 relative group">
                                    <img
                                        src="immagini/io.png"
                                        alt="Emanuele Baccigalupi"
                                        loading="lazy"
                                        className="w-full h-full object-cover filter grayscale hover:grayscale-0 transition-all duration-700"
                                    />
                                    <div className="absolute inset-0 border border-white/10 pointer-events-none"></div>
                                </div>
                                </div>
                            </div>

                            {/* Text Column */}
                            <div className="piombo-col w-full text-left">
                                <span className="piombo" aria-hidden="true"></span>
                                <h2 className="brand-font text-4xl md:text-5xl text-white mb-6">Chi <span className="text-neutral-600">sono</span></h2>
                                <div className="barra-seduta w-12 h-1 bg-red-600 mb-8"><Seduto /></div>

                                <div className="prose prose-invert text-neutral-400 leading-relaxed space-y-6 mb-8">
                                    <p>
                                        Nato a Carrara nel 2001, <strong>Baccigalupi</strong> è un artista poliedrico la cui ricerca spazia tra teatro, musica e arti visive.
                                    </p>
                                    <p>
                                        Dopo una formazione come attore teatrale e liricista, ha abbracciato le arti multimediali studiando presso la <em>Scuola di Nuove Tecnologie per l'Arte</em> dell'Accademia di Belle Arti di Carrara.
                                    </p>
                                    <p>
                                        La sua opera esplora la memoria, il cosmo e la percezione umana, fondendo suono e immagine in esperienze immersive che sfidano la gravità emotiva e la narrazione tradizionale.
                                    </p>
                                </div>

                                {/* QR Code Section */}
                                <div className="mb-8 flex flex-col items-start gap-3">
                                    <span className="text-xs text-neutral-500 uppercase tracking-widest font-bold"></span>
                                    <a href="https://www.ebmaker.it" target="_blank" rel="noopener noreferrer" className="p-2 bg-white rounded-md w-24 h-24 hover:scale-105 transition-transform duration-300 shadow-lg shadow-red-900/20">
                                        <img
                                            src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=https://www.ebmaker.it"
                                            loading="lazy" decoding="async"
                                            alt="QR Code www.ebmaker.it"
                                            className="w-full h-full object-contain"
                                        />
                                    </a>
                                </div>

                                {/* Exhibitions List */}
                                <div className="space-y-4 border-t border-neutral-800 pt-8">
                                    <h3 className="text-white font-bold uppercase tracking-widest text-sm mb-4">Mostre & Partecipazioni</h3>
                                    <Espandi id="bio-mostre" chiuso="apri le mostre" aperto="richiudi">
                                    <ul className="space-y-3 text-sm text-neutral-400">
                                        <li>
                                            <a href="https://overthereal.com/memorie-dal-cosmo/" target="_blank" className="hover:text-red-500 transition-colors flex items-center gap-2 group">
                                                Over The Real - Memorie dal Cosmo <Icons.ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                                            </a>
                                        </li>
                                        <li>
                                            <a href="https://luccatimes.it/musa-pietrasanta-la-mostra-multimediale-presente-indicativo/" target="_blank" className="hover:text-red-500 transition-colors flex items-center gap-2 group">
                                                Musa Pietrasanta - Presente Indicativo <Icons.ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                                            </a>
                                        </li>
                                        <li>
                                            <a href="https://thegramjournal.com/de-digitalis-natura-nella-galleria-the-project-space-le-nuove-frontiere-dell-arte-digitale/" target="_blank" className="hover:text-red-500 transition-colors flex items-center gap-2 group">
                                                The Project Space - De Digitalis Natura <Icons.ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                                            </a>
                                        </li>
                                    </ul>
                                    </Espandi>
                                </div>
                            </div>
                        </div>


                    </div>


                </section>
            );
        };

        const Footer = () => (
            <footer id="contact" className="relative bg-neutral-950 py-12 md:py-24 border-t border-neutral-900">
                <Discesa n={8} />
                <Soglia n={8} />
                <RagnoFilo giu={90} ciclo={13} rit={4} />
                <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-2 gap-12 items-center">
                    <div>
                        <p className="text-neutral-500 max-w-md">
                            Disponibile per collaborazioni su progetti multimediali, installazioni sonore e regia.
                        </p>
                    </div>

                    <div className="flex flex-col gap-4 items-start md:items-end">
                        <a href="mailto:emanuelebaccigalupi@gmail.com" className="flex items-center gap-4 text-white hover:text-red-500 transition-colors text-xl font-light">
                            emanuelebaccigalupi@gmail.com <Icons.Mail />
                        </a>
                        <button type="button" className="scrivimi" onClick={(e) => { const b = e.currentTarget; try { navigator.clipboard.writeText('emanuelebaccigalupi@gmail.com'); b.textContent = 'copiata ✓'; } catch (err) { window.location.href = 'mailto:emanuelebaccigalupi@gmail.com'; } setTimeout(() => { b.textContent = 'copia la mail'; }, 1800); }}>copia la mail</button>

                        <a href="https://www.instagram.com/emanuele_baccigalupi/" target="_blank" className="flex items-center gap-4 text-neutral-400 hover:text-white transition-colors text-lg">
                            @emanuele_baccigalupi <Icons.Instagram />
                        </a>

                        <a href="https://www.youtube.com/@Emanuele_baccigalupi" target="_blank" className="flex items-center gap-4 text-neutral-400 hover:text-white transition-colors text-lg">
                            Canale YouTube <Icons.Youtube />
                        </a>
                    </div>
                </div>
                <div className="max-w-7xl mx-auto px-6"><PalcoFine /></div>
                <div className="max-w-7xl mx-auto px-6 mt-16 pt-8 border-t border-neutral-900 flex justify-between text-neutral-600 text-sm">
                    <p>&copy; {new Date().getFullYear()} Emanuele Baccigalupi.</p>
                    <p>Carrara, Italy.</p>
                </div>
            </footer>
        );

        const App = () => {
            const [activeSection, setActiveSection] = useState('home');

            useEffect(() => {
                /* dove sei: le cime delle sezioni si misurano di rado (ogni misura costringe il browser a
                   rifare i conti di tutta la pagina), e il conto si fa al massimo una volta per fotogramma */
                const sections = ['home', 'kaoss', 'cosmo', 'visual-ai', 'interattivo', 'illustrations', 'materials', 'portfolio', 'bio', 'contact'];
                let cime = null, inCoda = false;
                const rimisura = () => { cime = null; };
                const misura = () => {
                    const y = window.scrollY;
                    cime = sections.map(id => { const el = document.getElementById(id); return el ? el.getBoundingClientRect().top + y : Infinity; });
                    const c = document.getElementById('contact');
                    cime.fineContatti = c ? c.getBoundingClientRect().bottom + y : Infinity;
                };
                const handleScroll = () => {
                    inCoda = false;
                    if (!cime) misura();
                    const y = window.scrollY;
                    // in fondo ai contatti (dopo c'e' la coda delle scene): resta Contatti
                    if (y + window.innerHeight >= cime.fineContatti - 100) { setActiveSection('contact'); return; }
                    let current = 'home';
                    sections.forEach((id, k) => { if (cime[k] - y <= 150) current = id; });
                    setActiveSection(current);
                };
                const onScroll = () => { if (!inCoda) { inCoda = true; requestAnimationFrame(handleScroll); } };
                const tic = setInterval(rimisura, 3000);
                window.addEventListener('scroll', onScroll, { passive: true });
                window.addEventListener('resize', rimisura);
                return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', rimisura); clearInterval(tic); };
            }, []);

            const scrollToSection = (id) => {
                const element = document.getElementById(id);
                if (element) {
                    window.scrollTo({
                        top: element.offsetTop,
                        behavior: 'smooth'
                    });
                    setActiveSection(id);
                    // il passo nella storia del browser: «indietro» riporta alla sezione di prima
                    if (window.location.hash !== '#' + id) window.history.pushState({ sezione: id }, '', '#' + id);
                }
            };
            useEffect(() => {
                const indietro = () => {
                    if (window.Storia && window.Storia.consumato) return;   // quell'«indietro» ha chiuso una foto o il computer
                    const id = (window.location.hash || '').replace(/^#/, '');
                    const el = id ? document.getElementById(id) : null;
                    window.scrollTo({ top: el ? el.offsetTop : 0, behavior: 'smooth' });
                    setActiveSection(id || 'home');
                };
                window.addEventListener('popstate', indietro);
                return () => window.removeEventListener('popstate', indietro);
            }, []);

            /* all'avvio si sta in home. Il browser, tornando sulla
               pagina, riporta da solo dove eravamo — e spesso quel
               punto è il Codice: qui la memoria del browser si spegne
               e si riparte dalla cima. L'ancora vale solo quando si
               arriva davvero da un'altra pagina (l'uscita dal museo
               scrive #interattivo, #kaoss...): una ricarica no. */
            useEffect(() => {
                if ("scrollRestoration" in window.history) {
                    window.history.scrollRestoration = "manual";
                }
                const nav = performance.getEntriesByType
                    ? performance.getEntriesByType("navigation")[0]
                    : null;
                const ricarica = !!nav && nav.type === "reload";
                if (ricarica && window.history.replaceState) {
                    window.history.replaceState(null, "", window.location.pathname + window.location.search);
                }
                const id = ricarica ? "" : (window.location.hash || "").replace(/^#/, "");
                const cima = () => {
                    const html = document.documentElement;
                    const prima = html.style.scrollBehavior;
                    html.style.scrollBehavior = "auto";
                    window.scrollTo(0, 0);
                    html.style.scrollBehavior = prima;
                };
                if (!id) {
                    const raf0 = window.requestAnimationFrame(cima);
                    return () => window.cancelAnimationFrame(raf0);
                }
                let tentativi = 0;
                let raf = 0;
                const vai = () => {
                    const el = document.getElementById(id);
                    if (el) {
                        window.scrollTo({ top: el.offsetTop, behavior: "auto" });
                        setActiveSection(id);
                        return;
                    }
                    if (tentativi++ < 300) raf = window.requestAnimationFrame(vai);
                    else cima();
                };
                vai();
                return () => window.cancelAnimationFrame(raf);
            }, []);

            return (
                <div className="min-h-screen bg-black text-white selection:bg-red-900 selection:text-white">
                    <MobileBottomNav scrollToSection={scrollToSection} activeSection={activeSection} />
                    {/* la barra in alto del computer non c'e' piu': anche qui il menu e' la sfera che galleggia */}
                    <Hero onScrollDown={() => scrollToSection("lavori")} />
                    <LavoriSection scrollToSection={scrollToSection} />
                    <IntroSection scrollToContact={() => scrollToSection('contact')} scrollToBio={() => scrollToSection('bio')} scrollToSection={scrollToSection} />
                    <Intermezzo n="05" sopra="#000" sotto="#0a0a0a" />

                    <KaossSection />
                    <Intermezzo n="06" sopra="#0a0a0a" sotto="#000" />
                    <CosmoSection />
                    <Intermezzo n="07" sopra="#000" sotto="#0a0a0a" />
                    <VisualAISection />
                    <Intermezzo n="08" sopra="#0a0a0a" sotto="#000" />

                    <InterattivoSection />
                    <IllustrationsSection />
                    <Intermezzo n="09" sopra="#000" sotto="#0a0a0a" />
                    <MaterialsSection />
                    <PortfolioSection />
                    <Intermezzo n="10" sopra="#0a0a0a" sotto="#000" />
                    <BioSection />
                    <Footer />
                    <Coda />
                </div>
            );
        };

        const root = ReactDOM.createRoot(document.getElementById('root'));
        root.render(<App />);
