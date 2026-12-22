window.onerror = function(msg, url, lineNo, columnNo, error) {
    const ws = document.getElementById('warning-screen');
    if (ws) {
        ws.innerHTML += `<div style="color:red; background:black; padding:10px; margin-top:20px; font-size:12px; font-family:monospace;">ERROR: ${msg}<br>Line: ${lineNo}</div>`;
    }
    return false;
};

let queue = [];
let currentIndex = 0;
let currentFolderImages = [];
let currentFolderData = null;
let currentIsSong = false;
let gainNode = null;
let audioCtx, analyser, dataArray;
let prevEnergy = 0;
let lastEpisode = null;
let currentIsTG = false;
let currentIsIntermezzoTG = false;
let currentIsFixedBackground = false;
let isLowEnd = false;

// ─── Performance Monitoring (Smart Low-End Mode) ───────────────────────────
function detectPerformance() {
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    const lowMemory = navigator.deviceMemory && navigator.deviceMemory < 4;
    const slowConnection = navigator.connection && (
        navigator.connection.saveData || 
        ['slow-2g', '2g', '3g'].includes(navigator.connection.effectiveType)
    );

    if (isMobile || lowMemory || slowConnection) {
        isLowEnd = true;
        document.body.classList.add('rk-low-end');
        console.log("RadioKaoSs: Low-End Mode Attivato (Performance/Mobile Optimization)");
    }
}
detectPerformance();

const GLITCH_IMAGES_POOL = [
    'cartella03/audio03.mp4'
];

// ─── Smart Loading System ──────────────────────────────────────────────────
const prefetchCache = new Set();
function prefetchNextFolder(index) {
    const next = queue[index];
    if (!next) return;
    
    // Precaricamento Audio
    const nextAudioUrl = next.audio ? `${next.cartella}/${next.audio}` : null;
    if (nextAudioUrl && !prefetchCache.has(nextAudioUrl)) {
        // Disabilitato il prefetch audio totale per permettere lo streaming tipo Spotify
        // senza intasare la rete. L'audio caricherà progressivamente al play.
        /*
        const link = document.createElement('link');
        link.rel = 'prefetch';
        link.as = 'audio';
        link.href = nextAudioUrl;
        document.head.appendChild(link);
        */
        prefetchCache.add(nextAudioUrl);
    }

    // Precaricamento Immagini - Disattivato su Low-End o in background per risparmiare risorse
    if (isLowEnd || document.hidden) return;

    const images = next.immagini || (next.isTG ? GLITCH_IMAGES_POOL : []);
    images.forEach(img => {
        let url = img;
        if (!url.startsWith('http') && !url.startsWith('immagini/') && !url.startsWith('../')) url = `${next.cartella}/${url}`;
        if (!prefetchCache.has(url)) {
            const i = new Image();
            i.src = url;
            prefetchCache.add(url);
        }
    });
}

// ─── Pubblicità — cartelle pronte, audio da aggiungere ──────────────────────
const PUB_CONFIG = [
    // { cartella: "pub-clinica",              titolo: "Clinica - Uccidi il Ricordo", isPub: true, audio: "audio.MP3" }, // File audio mancante
    { cartella: "pub-purify", titolo: "Purify", isPub: true, audio: "audio.MP3", immagini: ["immagine.png", "0410 (3).png"] },
    { cartella: "pub-lucidus", titolo: "Lucidus", isPub: true, audio: "audio.MP3", immagini: ["immagine.png"] },
    { cartella: "pub-latte-materno", titolo: "Latte Materno", isPub: true, audio: "audio.MP3", immagini: ["immagine.png", "0410 (3).png"] },
    { cartella: "pub-spedizione-su-venere", titolo: "Spedizione su Venere", isPub: true, audio: "audio.MP3", immagini: ["immagine.jpg"] },
    { cartella: "pub-ciclette-interattiva", titolo: "Ciclette Interattiva", isPub: true, audio: "audio.MP3", immagini: ["0410 (3).png", "0410 (3)(1).png", "0410 (3)(2).png", "0410 (3)(3).png"] },
];

// ─── Canzoni — integrate nella queue come gli altri canali ───────────────────
const SONGS_CONFIG = [
    { cartella: "canzoni", audio: "La fantasia.mp3", titolo: "La Fantasia", isSong: true },
    { cartella: "canzoni", audio: "Nadia.mp3", titolo: "Nadia", isSong: true },
    { cartella: "canzoni", audio: "Ughi bughi bughi.mp3", titolo: "Ughi Bughi Bughi", isSong: true },
    { cartella: "canzoni", audio: "charles.mp3", titolo: "Charles", isSong: true },
    { cartella: "canzoni", audio: "corre il coniglio.mpeg", titolo: "Corre il Coniglio", isSong: true },
    { cartella: "canzoni", audio: "destino formicaio.MP3", titolo: "Destino Formicaio", isSong: true },
    { cartella: "canzoni", audio: "destino sgarbato.mpeg", titolo: "Destino Sgarbato", isSong: true },
    { cartella: "canzoni", audio: "diabolicus.mp3", titolo: "Diabolicus", isSong: true },
    { cartella: "canzoni", audio: "dio.mpeg", titolo: "Dio", isSong: true },
    { cartella: "canzoni", audio: "dove il tramonto brucia.mpeg", titolo: "Dove il Tramonto Brucia", isSong: true },
    { cartella: "canzoni", audio: "e ritorna il giorno.mpeg", titolo: "E Ritorna il Giorno", isSong: true },
    { cartella: "canzoni", audio: "fine del mondo.mp3", titolo: "Fine del Mondo", isSong: true },
    { cartella: "canzoni", audio: "icaro.mpeg", titolo: "Icaro", isSong: true },
    { cartella: "canzoni", audio: "mortem.MP3", titolo: "Mortem", isSong: true },
    { cartella: "canzoni", audio: "non voglio.mpeg", titolo: "Non Voglio", isSong: true },
    { cartella: "canzoni", audio: "passami la cartapesta.mp3", titolo: "Passami la Cartapesta", isSong: true },
    { cartella: "canzoni", audio: "sarà.mp3", titolo: "Sarà", isSong: true },
    { cartella: "canzoni", audio: "satan.MP3", titolo: "Satan", isSong: true },
    { cartella: "canzoni", audio: "sei sicura.MP3", titolo: "Sei Sicura", isSong: true },
];

// ─── TG del Cosmo — Sequenza ordinata ────────────────────────────────────────
const TG_CONFIG = [
    { cartella: "tg del cosmo", audio: "tg0.mpeg", titolo: "TG del Cosmo 0", isTG: true },
    { cartella: "tg del cosmo", audio: "tg1.MP3", titolo: "TG del Cosmo 1", isTG: true },
    { cartella: "tg del cosmo", audio: "tg2.MP3", titolo: "TG del Cosmo 2", isTG: true },
    { cartella: "tg del cosmo", audio: "tg3.MP3", titolo: "TG del Cosmo 3", isTG: true },
    { cartella: "tg del cosmo", audio: "tg4.MP3", titolo: "TG del Cosmo 4", isTG: true },
    { cartella: "tg del cosmo", audio: "tg5.MP3", titolo: "TG del Cosmo 5", isTG: true },
    { cartella: "tg del cosmo", audio: "tg6.MP3", titolo: "TG del Cosmo 6", isTG: true },
    { cartella: "tg del cosmo", audio: "tg7.MP3", titolo: "TG del Cosmo 7", isTG: true },
    { cartella: "tg del cosmo", audio: "tg8.MP3", titolo: "TG del Cosmo 8", isTG: true },
];

// ─── GUI ──────────────────────────────────────────────────────────────────────
const guiElements = {
    acceptBtnSongs: document.getElementById('accept-btn-songs'),
    acceptBtnTotal: document.getElementById('accept-btn-total'),
    warningScreen: document.getElementById('warning-screen'),
    vhsContainer: document.getElementById('vhs-container'),
    audioElement: document.getElementById('main-audio'),
    camVideo: document.getElementById('webcam-video'),
    canvas: document.getElementById('glitch-canvas'),
    montageContainer: document.getElementById('montage-container')
};
const ctx = guiElements.canvas.getContext('2d', { willReadFrequently: true });
let beatCooldown = 0, currentLayout = 'single', layoutBeatsLeft = 0;
let currentMode = 'total';

// Tutte le immagini personali per lo sfondo delle canzoni
const PERSONAL_IMAGES = typeof tueImmaginiCreate !== 'undefined' ? tueImmaginiCreate : [];

// ─── Queue — canali + canzoni + pubblicità con il giusto intermezzo ───────────
function buildShuffledQueue() {
    // Intermezzi per tipo
    const folder0 = RADIO_CONFIG.find(cfg => cfg.cartella === "cartella0");  // prima di canali 2-15
    const folder01 = {
        cartella: "cartella01", audio: "audio01.MP3",          // prima delle canzoni
        immagini: ["audio01.mp4"], titolo: "Intermezzo Musica"
    };
    const folder02 = {
        cartella: "cartella02", audio: "audio02.MP3",          // prima delle pubblicità
        immagini: ["audio02.mp4"], titolo: "Intermezzo Pubblicità"
    };
    const folder03 = {
        cartella: "cartella03", audio: "audio03.MP3",          // prima del TG del Cosmo
        immagini: ["audio03.mp4"], titolo: "Memorie del Cosmo"
    };
    const folder1 = RADIO_CONFIG.find(cfg => cfg.cartella === "cartella1");  // parte senza intro

    if (!folder0) return [];

    // Pool principale: canali 2-15 + canzoni + pubblicità
    let pool = [
        ...RADIO_CONFIG.filter(cfg => cfg.cartella !== "cartella0" && cfg.cartella !== "cartella1"),
        ...SONGS_CONFIG,
        ...PUB_CONFIG.filter(p => p.audio),
    ];

    // Fisher-Yates shuffle per il pool principale
    for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    // Intersperse TG_CONFIG in ordine crescente nel pool randomico
    const tgEpisodes = [...TG_CONFIG];
    const step = Math.floor(pool.length / (tgEpisodes.length + 1)) || 1;
    for (let i = 0; i < tgEpisodes.length; i++) {
        const insertPos = (i + 1) * step + i;
        if (insertPos < pool.length) {
            pool.splice(insertPos, 0, tgEpisodes[i]);
        } else {
            pool.push(tgEpisodes[i]);
        }
    }

    // Estraiamo forzatamente una pubblicità per metterla dopo la cartella1
    let firstAd = null;
    const adIdx = pool.findIndex(ep => ep.isPub);
    if (adIdx !== -1) {
        firstAd = pool.splice(adIdx, 1)[0];
    }

    const result = [];

    // cartella1 parte sempre per primo, senza intro
    if (folder1) result.push(folder1);

    // Se abbiamo trovato una pubblicità, la mettiamo subito dopo (con intermezzo cartella02)
    if (firstAd) {
        result.push(folder02);
        result.push(firstAd);
    }

    // Per ogni altro episodio → intermezzo corretto
    for (const ep of pool) {
        if (ep.isSong) result.push(folder01); // intermezzo musica
        else if (ep.isPub) result.push(folder02); // intermezzo pubblicità
        else if (ep.isTG) result.push(folder03); // intermezzo TG
        else result.push(folder0);  // intermezzo canale normale
        result.push(ep);
    }

    const lastKey = e => e.cartella + (e.audio || '');
    if (pool.length) lastEpisode = lastKey(pool[pool.length - 1]);
    return result;
}
function buildSongsQueue() {
    let pool = [...SONGS_CONFIG];
    for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const result = [];
    const folder01 = {
        cartella: "cartella01", audio: "audio01.MP3",
        immagini: ["audio01.mp4"], titolo: "Intermezzo Musica"
    };
    for (const ep of pool) {
        result.push(folder01);
        result.push(ep);
    }
    return result;
}
function initQueue(mode = 'total') { 
    queue = mode === 'songs' ? buildSongsQueue() : buildShuffledQueue(); 
    currentIndex = 0; 
}

// ─── Audio ────────────────────────────────────────────────────────────────────
function initAudio() {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    analyser = audioCtx.createAnalyser();
    const src = audioCtx.createMediaElementSource(guiElements.audioElement);
    const cmp = audioCtx.createDynamicsCompressor();
    cmp.threshold.setValueAtTime(-24, audioCtx.currentTime);
    cmp.knee.setValueAtTime(10, audioCtx.currentTime);
    cmp.ratio.setValueAtTime(4, audioCtx.currentTime);
    cmp.attack.setValueAtTime(0.003, audioCtx.currentTime);
    cmp.release.setValueAtTime(0.25, audioCtx.currentTime);
    gainNode = audioCtx.createGain();
    gainNode.gain.setValueAtTime(0.7, audioCtx.currentTime);
    src.connect(cmp); cmp.connect(gainNode);
    gainNode.connect(analyser); analyser.connect(audioCtx.destination);
    analyser.fftSize = 512;
    dataArray = new Uint8Array(analyser.frequencyBinCount);

    // Media Session Setup
    if ('mediaSession' in navigator) {
        navigator.mediaSession.setActionHandler('play', () => {
            guiElements.audioElement.play();
            navigator.mediaSession.playbackState = "playing";
            const pp = document.getElementById('rk-playpause');
            if (pp) pp.innerHTML = '&#10074;&#10074;';
        });
        navigator.mediaSession.setActionHandler('pause', () => {
            guiElements.audioElement.pause();
            navigator.mediaSession.playbackState = "paused";
            const pp = document.getElementById('rk-playpause');
            if (pp) pp.innerHTML = '&#9654;';
        });
        navigator.mediaSession.setActionHandler('nexttrack', () => {
            playNext();
        });
        navigator.mediaSession.setActionHandler('previoustrack', () => {
            playPrevious();
        });
    }
    // A SCHERMO SPENTO (come Spotify): la radio continua a suonare. Se il telefono sospende il contesto
    // audio quando si chiude lo schermo, lo si riaccende subito; al ritorno si ricontrolla tutto.
    const sveglia = () => {
        if (audioCtx && audioCtx.state !== 'running' && !guiElements.audioElement.paused) audioCtx.resume().catch(() => {});
    };
    if (audioCtx.addEventListener) audioCtx.addEventListener('statechange', sveglia);
    document.addEventListener('visibilitychange', sveglia);
    window.addEventListener('pageshow', sveglia);
    guiElements.audioElement.addEventListener('play', () => { sveglia(); try { navigator.mediaSession.playbackState = 'playing'; } catch (e) { } });
    guiElements.audioElement.addEventListener('pause', () => { try { navigator.mediaSession.playbackState = 'paused'; } catch (e) { } });
}
function restoreGain() {
    if (!gainNode || !audioCtx) return;
    gainNode.gain.cancelScheduledValues(audioCtx.currentTime);
    gainNode.gain.setValueAtTime(0.7, audioCtx.currentTime);
}

// ─── Playback ─────────────────────────────────────────────────────────────────
// Sfondo statico per canzoni
let songBgEl = null;
function showSongBg() {
    if (!songBgEl) {
        songBgEl = document.createElement('div');
        songBgEl.id = 'song-bg';
        guiElements.vhsContainer.appendChild(songBgEl);
    }
    if (PERSONAL_IMAGES.length > 0) {
        const img = PERSONAL_IMAGES[Math.floor(Math.random() * PERSONAL_IMAGES.length)];
        songBgEl.style.backgroundImage = `url('${img}')`;
    }
    songBgEl.style.display = 'block';
}
function hideSongBg() {
    if (songBgEl) songBgEl.style.display = 'none';
}

function updateMediaSession(folder) {
    if ('mediaSession' in navigator) {
        // A schermo spento (come Spotify): titolo, Radio Kaoss, e la favicon del sito come copertina
        // (ingrandita a pixel netti: immagini/favicon-96/192/512.png)
        const fav = (n) => new URL(`../immagini/favicon-${n}.png`, location.href).href;
        navigator.mediaSession.metadata = new MediaMetadata({
            title: folder.titolo || 'Trasmissione Radio',
            artist: 'Radio Kaoss',
            album: 'Radio Kaoss Live',
            artwork: [
                { src: fav(96), sizes: '96x96', type: 'image/png' },
                { src: fav(192), sizes: '192x192', type: 'image/png' },
                { src: fav(512), sizes: '512x512', type: 'image/png' }
            ]
        });
        try { navigator.mediaSession.playbackState = guiElements.audioElement.paused ? 'paused' : 'playing'; } catch (e) { }
    }
}

function playFolder(folder) {
    currentIsSong = folder.isSong || false;
    currentIsTG = folder.isTG || false;
    currentIsIntermezzoTG = folder.cartella === "cartella03";
    currentFolderData = folder;
    restoreGain();

    // Gestione Logo Dynamico (Scritta1 vs Scritta2)
    const logo = document.getElementById('radio-logo-react');
    if (logo) {
        // Reset base
        logo.src = 'giff/scritta.jpeg';
        logo.classList.remove('white-logo');

        if (currentIsIntermezzoTG) {
            // SEQUENZA SPECIALE CARTELLA03: radio kaoss scompare in un glitch -> appare memorie del cosmo
            setTimeout(() => {
                if (!currentIsIntermezzoTG) return;
                // Fase 1: Glitch intenso (gestito via CSS o renderTick trigger)
                logo.style.filter = 'url(#chromakey) hue-rotate(90deg) brightness(3) contrast(5)';
                setTimeout(() => {
                    if (!currentIsIntermezzoTG) return;
                    // Fase 2: Switch a Memorie del Cosmo
                    logo.src = 'giff/scirtta2.jpeg';
                    logo.classList.add('white-logo');
                    logo.style.filter = ''; // Reset filter logic handled by class
                }, 400); // Durata del glitch di transizione
            }, 3500); // Tempo di attesa prima del cambio
        } else if (currentIsTG) {
            logo.src = 'giff/scirtta2.jpeg';
            logo.classList.add('white-logo');
        }
    }

    // Gestione Sfondo Fisso per Intermezzi (0, 01, 02), cartella03 e TG
    currentIsFixedBackground = ["cartella0", "cartella01", "cartella02", "cartella03"].includes(folder.cartella) || folder.isTG;

    if (currentIsFixedBackground) {
        let fixedVideo = document.getElementById('fixed-glitch-video');
        if (!fixedVideo) {
            fixedVideo = document.createElement('video');
            fixedVideo.id = 'fixed-glitch-video';
            fixedVideo.autoplay = true;
            fixedVideo.loop = true;
            fixedVideo.muted = true;
            fixedVideo.playsInline = true;
            guiElements.vhsContainer.appendChild(fixedVideo);
        }

        // Determina il file corretto: audioX.mp4
        let videoFile = "audio03.mp4"; // Default per TG e cartella03
        if (folder.cartella === "cartella0") videoFile = "audio0.mp4";
        else if (folder.cartella === "cartella01") videoFile = "audio01.mp4";
        else if (folder.cartella === "cartella02") videoFile = "audio02.mp4";
        
        fixedVideo.src = `${folder.cartella}/${videoFile}`;
        fixedVideo.style.display = 'block';
        fixedVideo.play().catch(() => {});
    } else {
        const fv = document.getElementById('fixed-glitch-video');
        if (fv) {
            fv.pause();
            fv.style.display = 'none';
            fv.src = "";
        }
    }

    // Audio path: se isSong, il file è già relativo alla root; altrimenti cartella/audio
    guiElements.audioElement.src = `${folder.cartella}/${folder.audio}`;

    // Abbassa il volume per cartella0, cartella03 e TG come richiesto
    if (gainNode && audioCtx) {
        let vol = 0.7;
        if (folder.cartella === "cartella0") vol = 0.35; 
        else if (folder.cartella === "cartella03") vol = 0.4;
        else if (folder.isTG) vol = 0.45; // Abbassato ulteriormente per TG
        
        gainNode.gain.setTargetAtTime(vol, audioCtx.currentTime, 0.1);
    }

    guiElements.audioElement.play().catch(e => console.error("Play failed:", e));

    if (currentIsSong) {
        if (currentMode === 'songs') {
            hideSongBg();
            currentFolderImages = [...PERSONAL_IMAGES];
            if (currentFolderImages.length > 0) {
                layoutBeatsLeft = 0;
                guiElements.montageContainer.innerHTML = '';
            }
        } else {
            // Nessun montaggio video — solo una immagine statica di sfondo
            currentFolderImages = [];
            guiElements.montageContainer.innerHTML = '';
            showSongBg();
        }
    } else {
        hideSongBg();
        // ─── GESTIONE MEDIA PERSISTENTI (TG DEL COSMO & GIF) ───
        const persistentTg = document.getElementById('persistent-tg-video');
        if (persistentTg) {
            if (currentIsTG) {
                persistentTg.src = 'cartella03/audio03.mp4';
                persistentTg.style.display = 'block';
                persistentTg.play().catch(e => console.log('Persistent TG non partito:', e));
            } else {
                persistentTg.pause();
                persistentTg.style.display = 'none';
                persistentTg.src = '';
            }
        }

        const persistentGiff = document.getElementById('persistent-giff-video');
        if (persistentGiff) {
            const isCartellaAudio = folder.cartella.match(/^cartella([2-9]|1[0-5])$/);
            if (isCartellaAudio) {
                persistentGiff.src = `giff/${Math.floor(Math.random() * 3) + 1}.gif`;
                persistentGiff.style.display = 'block';
            } else {
                persistentGiff.style.display = 'none';
                persistentGiff.src = '';
            }
        }

        // Logica per TG e Cartella03: Video base + pool di immagini oculari
        if (currentIsTG || currentIsIntermezzoTG) {
            currentFolderImages = [...GLITCH_IMAGES_POOL];
            beatCooldown = 0;
        } else {
            currentFolderImages = (folder.immagini || []).map(img => {
                if (img.startsWith('http') || img.startsWith('immagini/') || img.startsWith('giff/') || img.startsWith('../')) return img;
                return `${folder.cartella}/${img}`;
            });
        }
        guiElements.montageContainer.innerHTML = '';
        if (!currentIsFixedBackground && currentFolderImages.length > 0) {
            spawnMontageLayer(false);
        }
    }
    refreshMenuHighlight();

    // Update Play/Pause button icon state
    const pp = document.getElementById('rk-playpause');
    if (pp) pp.innerHTML = '&#10074;&#10074;';

    updateMediaSession(folder);
    if ('mediaSession' in navigator) {
        navigator.mediaSession.playbackState = "playing";
    }
}

function playNext() {
    if (queue.length === 0) return;
    if (currentIndex >= queue.length) { queue = buildShuffledQueue(); currentIndex = 0; }
    playFolder(queue[currentIndex]);
    currentIndex++;
    
    // Smart prefetch dell'elemento successivo
    prefetchNextFolder(currentIndex);
}

function playPrevious() {
    if (queue.length === 0) return;
    currentIndex -= 2; // -1 per tornare all'attuale, -1 per il precedente
    if (currentIndex < 0) currentIndex = 0;
    playFolder(queue[currentIndex]);
    currentIndex++;
}

guiElements.audioElement.addEventListener('ended', playNext);
guiElements.audioElement.addEventListener('error', playNext);

// Aggiornamento progress bar barra audio e dissolvenza
guiElements.audioElement.addEventListener('timeupdate', () => {
    const a = guiElements.audioElement;
    if (!a.duration || isNaN(a.duration)) return;
    const rem = a.duration - a.currentTime;

    // Sync audio progress bar
    const progBar = document.getElementById('audio-progress');
    if (progBar && !progBar.isDragging) {
        progBar.value = (a.currentTime / a.duration) * 100;
    }

    if (!gainNode || !audioCtx) return;
    if (currentFolderData?.cartella === "cartella0") return; // nessuna dissolvenza per l'intermezzo
    
    if (rem <= 2.0 && rem > 0) gainNode.gain.setTargetAtTime(0, audioCtx.currentTime, 0.5);
});

// ─── Avvio ────────────────────────────────────────────────────────────────────
const startGame = (mode) => {
    currentMode = mode;
    guiElements.warningScreen.style.display = 'none';
    guiElements.vhsContainer.style.display = 'block';
    initQueue(mode);
    initAudio();
    if (document.getElementById('usa-camera')?.checked) initTracking();
    playNext();
    buildMenu();
};

if (guiElements.acceptBtnSongs) {
    guiElements.acceptBtnSongs.addEventListener('click', () => startGame('songs'));
}
if (guiElements.acceptBtnTotal) {
    guiElements.acceptBtnTotal.addEventListener('click', () => startGame('total'));
}

// ─── Webcam ───────────────────────────────────────────────────────────────────
function initTracking() {
    if (!navigator.mediaDevices?.getUserMedia) return;
    navigator.mediaDevices.getUserMedia({ video: true })
        .then(s => { guiElements.camVideo.srcObject = s; guiElements.camVideo.play(); })
        .catch(e => console.error("Camera:", e));
}
// ─── Menu unificato (tendina dall'alto) ───────────────────────────────────────
function buildMenu() {
    if (document.getElementById('rk-toggle')) return;

    // Bottone PREV
    const prev = document.createElement('button');
    prev.id = 'rk-prev';
    prev.innerHTML = '&laquo;';
    prev.title = 'PREV';
    prev.addEventListener('click', (e) => {
        e.stopPropagation();
        playPrevious();
    });
    document.body.appendChild(prev);

    // Bottone SKIP - Solo freccia
    const skip = document.createElement('button');
    skip.id = 'rk-skip';
    skip.innerHTML = '&raquo;';
    skip.title = 'SKIP';
    skip.addEventListener('click', (e) => {
        e.stopPropagation();
        playNext();
    });
    document.body.appendChild(skip);

    const playPause = document.createElement('button');
    playPause.id = 'rk-playpause';
    playPause.innerHTML = '&#10074;&#10074;';
    playPause.title = 'PLAY/PAUSE';
    playPause.addEventListener('click', (e) => {
        e.stopPropagation();
        if (guiElements.audioElement.paused) {
            guiElements.audioElement.play();
            playPause.innerHTML = '&#10074;&#10074;';
        } else {
            guiElements.audioElement.pause();
            playPause.innerHTML = '&#9654;';
        }
    });
    document.body.appendChild(playPause);

    const toggle = document.createElement('button');
    toggle.id = 'rk-toggle';
    toggle.innerHTML = '&#9776;';
    toggle.title = 'MENU';
    toggle.addEventListener('click', e => {
        e.stopPropagation();
        document.getElementById('rk-menu').classList.toggle('open');
    });
    document.body.appendChild(toggle);

    const menu = document.createElement('div');
    menu.id = 'rk-menu';
    document.body.appendChild(menu);

    // Bottone TORNA AL SITO (interno al menu, in alto)
    const backBtn = document.createElement('a');
    backBtn.id = 'rk-back-home';
    backBtn.href = '../index.html?riavvio';
    backBtn.textContent = 'TORNA AL SITO';
    backBtn.className = 'rk-item';
    backBtn.style.cssText = 'text-decoration:none; display:block; text-align:center; font-family:Syncopate,sans-serif; font-size:10px; letter-spacing:3px; padding:15px; border-bottom:1px solid #222; background:rgba(40,0,0,0.2); color:#fff;';
    menu.appendChild(backBtn);

    const list = document.createElement('div');
    list.className = 'rk-list';

    // Tutti gli elementi in un'unica lista
    if (currentMode === 'total') {
        // Prima: canali (cartella0 + 1-15) in ordine
        const allChannels = [...RADIO_CONFIG].sort((a, b) => {
            const n = x => parseInt(x.cartella.replace('cartella', '')) || 0;
            return n(a) - n(b);
        });
        allChannels.forEach(cfg => {
            const num = cfg.cartella.replace('cartella', '').padStart(2, '0');
            const btn = makeItem(`${num}  ${cfg.titolo || cfg.cartella}`);
            btn.dataset.ref = cfg.cartella;
            btn.addEventListener('click', () => {
                const idx = queue.findIndex(q => q.cartella === cfg.cartella && !q.isSong);
                if (idx !== -1) currentIndex = idx; else queue.splice(currentIndex, 0, cfg);
                guiElements.audioElement.pause();
                guiElements.audioElement.currentTime = 0;
                playNext();
                menu.classList.remove('open');
            });
            list.appendChild(btn);
        });
    }

    // Poi: canzoni in ordine alfabetico
    [...SONGS_CONFIG].sort((a, b) => a.titolo.localeCompare(b.titolo)).forEach(song => {
        const btn = makeItem(`  — ${song.titolo}`);
        btn.dataset.ref = song.cartella + '/' + song.audio;
        btn.addEventListener('click', () => {
            const folder01 = { cartella: "cartella01", audio: "audio01.MP3", immagini: ["audio01.mp4"], titolo: "Intermezzo Musica" };
            queue.splice(currentIndex, 0, folder01, song);
            guiElements.audioElement.pause();
            guiElements.audioElement.currentTime = 0;
            playNext();
            menu.classList.remove('open');
        });
        list.appendChild(btn);
    });

    if (currentMode === 'total') {
        // Pubblicità
        const sepPub = document.createElement('div');
        sepPub.className = 'rk-separator';
        list.appendChild(sepPub);
        PUB_CONFIG.forEach(pub => {
            const btn = makeItem(`  * ${pub.titolo}`);
            btn.dataset.ref = pub.cartella;
            btn.addEventListener('click', () => {
                const folder02 = { cartella: "cartella02", audio: "audio02.MP3", immagini: ["audio02.mp4"], titolo: "Intermezzo Pubblicità" };
                queue.splice(currentIndex, 0, folder02, pub);
                guiElements.audioElement.pause();
                guiElements.audioElement.currentTime = 0;
                playNext();
                menu.classList.remove('open');
            });
            list.appendChild(btn);
        });

        // TG del Cosmo
        const sepTG = document.createElement('div');
        sepTG.className = 'rk-separator';
        list.appendChild(sepTG);
        TG_CONFIG.forEach(tg => {
            const btn = makeItem(`  > ${tg.titolo}`);
            btn.dataset.ref = tg.cartella + '/' + tg.audio;
            btn.addEventListener('click', () => {
                const folder03 = { cartella: "cartella03", audio: "audio03.MP3", immagini: ["audio03.mp4"], titolo: "Memorie del Cosmo" };
                queue.splice(currentIndex, 0, folder03, tg);
                guiElements.audioElement.pause();
                guiElements.audioElement.currentTime = 0;
                playNext();
                menu.classList.remove('open');
            });
            list.appendChild(btn);
        });
    }

    menu.appendChild(list);

    document.addEventListener('click', () => menu.classList.remove('open'));
    menu.addEventListener('click', e => e.stopPropagation());
}

function makeItem(text) {
    const b = document.createElement('button');
    b.className = 'rk-item';
    b.textContent = text;
    return b;
}

function refreshMenuHighlight() {
    document.querySelectorAll('.rk-item').forEach(btn => {
        btn.classList.remove('active');
        if (!currentFolderData) return;

        let ref = currentFolderData.cartella;
        if (currentIsSong) {
            ref = currentFolderData.cartella + '/' + currentFolderData.audio;
        }

        if (btn.dataset.ref === ref) btn.classList.add('active');
    });
}

// ─── Render Loop ──────────────────────────────────────────────────────────────
window.addEventListener('resize', () => {
    guiElements.canvas.width = window.innerWidth;
    guiElements.canvas.height = window.innerHeight;
});
guiElements.canvas.width = window.innerWidth;
guiElements.canvas.height = window.innerHeight;

function renderTick() {
    requestAnimationFrame(renderTick);
    if (guiElements.vhsContainer.style.display === 'none' || document.hidden) return;

    let energy = 0;
    if (analyser) {
        analyser.getByteFrequencyData(dataArray);
        for (let i = 1; i < 40; i++) energy += dataArray[i];
        energy /= 39;
    }
    const delta = energy - prevEnergy;
    prevEnergy = energy;
    let isHardBeat = (delta > 8) && (energy > 30);

    let bE = 0, mE = 0;
    if (analyser) {
        for (let i = 1; i < 5; i++)   bE += dataArray[i];
        for (let i = 15; i < 35; i++) mE += dataArray[i];
        bE /= 4; mE /= 20;
    }
    if (mE > 40 && bE < 10) { guiElements.montageContainer.innerHTML = ''; isHardBeat = false; }

    const logo = document.getElementById('radio-logo-react');
    if (logo) {
        logo.style.display = 'block'; // Ovunque

        // Glitch a ritmo per la scritta (speciale per TG/Cartella03)
        let scale = 1 + energy / 800;
        let skew = 0;
        let transX = -50, transY = -50;

        if (currentIsTG || currentIsIntermezzoTG) {
            scale = 1 + energy / 400; // Pulsazione più forte
            if (isHardBeat) {
                skew = (Math.random() - 0.5) * 15;
                transX += (Math.random() - 0.5) * 5;
                transY += (Math.random() - 0.5) * 5;
            }
        }

        logo.style.transform = `translate(${transX}%, ${transY}%) scale(${scale}) skew(${skew}deg)`;
        logo.style.opacity = 0.90 + Math.min(0.10, energy / 255);
    }

    // Animazione beat sull'immagine statica durante le canzoni
    if (currentIsSong && songBgEl) {
        const isMobile = window.innerWidth <= 600;
        const rotation = isMobile ? 'rotate(90deg)' : '';
        const songScale = (isMobile ? 1.1 : 1) + (energy / 600);
        songBgEl.style.transform = `${rotation} scale(${songScale})`;
        songBgEl.style.transition = 'transform 0.15s ease-out';
    }

    const w = guiElements.canvas.width, h = guiElements.canvas.height;
    ctx.fillStyle = 'rgba(3,3,3,0.45)';
    ctx.fillRect(0, 0, w, h);

    // Disegno Processamento Webcam (Completamente disattivata per cartelle con video fisso)
    if (currentIsFixedBackground) {
        guiElements.canvas.style.opacity = '0';
        
        // Animazione beat anche per il video fisso background (ribaltato su mobile)
        const fv = document.getElementById('fixed-glitch-video');
        if (fv && fv.style.display !== 'none') {
            const isMobile = window.innerWidth <= 600;
            const rotation = isMobile ? 'rotate(90deg)' : '';
            const fvScale = (isMobile ? 1.1 : 1) + (energy / 750);
            fv.style.transform = `${rotation} scale(${fvScale})`;
        }
    } else {
        guiElements.canvas.style.opacity = '0.7';
        if (guiElements.camVideo.readyState === guiElements.camVideo.HAVE_ENOUGH_DATA) {
            if (Math.random() > 0.8) {
                ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.08})`;
                ctx.fillRect(0, Math.random() * h, w, Math.random() * 5);
            }
        }
    }

    let isCrazyCartella1 = currentFolderData?.cartella === 'cartella1' && guiElements.audioElement.currentTime >= 87;
    let forceBeat = isHardBeat;
    if (isCrazyCartella1) {
        // Su cartella1 oltre 1:27 forceBeat sempre true per fare impazzire il montaggio
        forceBeat = true;
    }

    // Montaggio video — NO per cartelle a video fisso, gestito tramite array currentFolderImages
    if (!currentIsFixedBackground && forceBeat && beatCooldown <= 0 && currentFolderImages.length > 0) {
        spawnMontageLayer(isCrazyCartella1);

        // Cooldown: Su mobile (Low-End) raddoppiamo i tempi d'attesa per evitare lag estremo da DOM reflow
        if (isCrazyCartella1) {
            beatCooldown = isLowEnd ? 85 : 45; // Cambio leggermente più lento su cellulare
        } else if (currentIsTG) {
            beatCooldown = isLowEnd ? 14 + Math.floor(Math.random() * 12) : 4 + Math.floor(Math.random() * 8);
        } else {
            beatCooldown = Math.random() > 0.7 ? 20 : Math.random() > 0.2 ? 70 : 150;
            if (isLowEnd) beatCooldown = Math.floor(beatCooldown * 1.8);
        }
    }
    if (beatCooldown > 0) beatCooldown--;
}
requestAnimationFrame(renderTick);

function spawnMontageLayer(isCrazy = false) {
    if (currentIsFixedBackground || !currentFolderImages || currentFolderImages.length === 0) return;
    
    // Su Low-End teniamo solo 1 layer alla volta per risparmiare memoria
    const maxLayers = isLowEnd ? 1 : 2;
    while (guiElements.montageContainer.children.length >= maxLayers) {
        const first = guiElements.montageContainer.firstChild;
        // Memory Cleanup: svuota src dei video/immagini prima di rimuovere
        first.querySelectorAll('video, img').forEach(media => {
            media.src = "";
            media.load?.();
            media.remove();
        });
        first.remove();
    }
    const layer = document.createElement('div');
    let blend = isCrazy ? 'hard-light' : 'normal';
    layer.style.cssText = `position:absolute;top:0;left:0;width:100%;height:100%;mix-blend-mode:${blend};`;
    if (layoutBeatsLeft <= 0) {
        const s = ['single', 'single', 'single', 'splitV', 'splitH', 'grid4'];
        currentLayout = s[Math.floor(Math.random() * s.length)];
        layoutBeatsLeft = 2 + Math.floor(Math.random() * 4);
    }
    layoutBeatsLeft--;
    layer.className = `layout-${currentLayout}`;
    const mult = currentLayout === 'splitV' || currentLayout === 'splitH' ? 2 : currentLayout === 'grid4' ? 4 : 1;
    for (let i = 0; i < mult; i++) {
        const useCamera = Math.random() > 0.95;
        let imgSrc = '';
        if (!useCamera) {
            let pool = currentFolderImages;
            if (isCrazy) {
                let cTime = guiElements.audioElement.currentTime;
                let storyKeywords = [];
                let extraGifs = [];
                // La fase apocalittica deve entrare molto prima! Scaliamo tutta la cronologia.
                if (cTime < 97) {
                    storyKeywords = ["ape", "monkey", "chimpanzee", "jungle", "primitive"];
                } else if (cTime < 107) {
                    storyKeywords = ["tribe", "indigenous", "spear", "hunter", "warriors"];
                } else if (cTime < 120) {
                    storyKeywords = ["roman", "gladiator", "sword", "knight", "battle", "blood", "iron"];
                } else if (cTime < 140) {
                    storyKeywords = ["trench", "ww1", "rifle", "factory", "commerce", "industry", "guns"];
                } else {
                    // Da 140 secondi (2 min 20s) fino alla fine, dominio apocalittico (guerra e trump)
                    storyKeywords = ["dictator", "trump", "putin", "army", "nuclear", "war", "massacre", "destruction", "weapons"];
                    // Inseriamo le GIF nucleari aggiunte dall'utente e le facciamo apparire spessissimo
                    extraGifs = [
                        "cartella1/atomic-bomb.gif", 
                        "cartella1/bombaatomi_nuxp91ui.gif", 
                        "cartella1/explosion-explode.gif", 
                        "cartella1/nbWJan.gif"
                    ];
                }
                // Generazione procedurale affidabile per l'evoluzione storica di cartella1
                pool = storyKeywords.map(k => `https://picsum.photos/seed/${encodeURIComponent(k)}_${Math.floor(Math.random() * 8)}/800/600`);
                if (extraGifs.length > 0) {
                    // Diamo un peso enorme alle gif nella selezione randomica e aggiungiamo più varianti
                    pool = pool.concat(extraGifs, extraGifs, extraGifs, extraGifs);
                }
            }
            
            imgSrc = pool[Math.floor(Math.random() * pool.length)];
            
            // Aggiungiamo r= solo se non è già il pool con seed o gif
            if (!isCrazy && imgSrc?.startsWith('http') && !imgSrc.includes('.gif') && !imgSrc.includes('/seed/')) {
                imgSrc += (imgSrc.includes('?') ? '&' : '?') + 'r=' + Math.random().toString(36).substring(7) + Date.now();
            }
        }
        let el;
        if (useCamera) {
            el = document.createElement('canvas');
            el.width = guiElements.camVideo.videoWidth || innerWidth;
            el.height = guiElements.camVideo.videoHeight || innerHeight;
            const cx = el.getContext('2d');
            cx.translate(el.width, 0); cx.scale(-1, 1);
            cx.drawImage(guiElements.camVideo, 0, 0, el.width, el.height);
        } else if (imgSrc?.toLowerCase().endsWith('.mp4') || imgSrc?.toLowerCase().endsWith('.webm')) {
            // Su Low-End evitiamo di caricare video nel montaggio per non saturare la RAM
            if (isLowEnd) continue;
            el = document.createElement('video');
            el.onerror = () => el.remove();
            Object.assign(el, { src: imgSrc, autoplay: true, loop: true, muted: true, playsInline: true });
        } else {
            el = document.createElement('img');
            el.onerror = () => {
                if (!el.dataset.fallback) {
                    el.dataset.fallback = 'true';
                    const fallbackPool = typeof PERSONAL_IMAGES !== 'undefined' && PERSONAL_IMAGES.length > 0
                        ? PERSONAL_IMAGES
                        : ['cartella1/atomic-bomb.gif', 'cartella1/explosion-explode.gif'];
                    if (fallbackPool.length > 0) {
                        el.src = fallbackPool[Math.floor(Math.random() * fallbackPool.length)];
                        return;
                    }
                }
                el.remove();
            };
            el.src = imgSrc;
        }
        // Opacità e Filtri Speciali
        let targetOpacity = 0.65;
        let currentContrast = 110 + Math.floor(Math.random() * 80);
        let filterStr = `contrast(${currentContrast}%) grayscale(100%)`;
        
        if (currentFolderData?.cartella === 'pub-lucidus') {
            targetOpacity = 0.85; // Più visibile per Lucidus
            currentContrast = 100; // Nessun contrasto forzato
            filterStr = `contrast(${currentContrast}%) grayscale(100%)`;
        } else if (isCrazy) {
            targetOpacity = 0.6 + Math.random() * 0.25; 
            currentContrast = 130 + Math.random() * 100;
            let redShift = `sepia(${50 + Math.random() * 50}%) hue-rotate(-20deg)`;
            filterStr = `contrast(${currentContrast}%) grayscale(${40 + Math.random() * 40}%) ${redShift} brightness(${70 + Math.random() * 50}%)`;
        } else {
            const folderNum = parseInt(currentFolderData?.cartella.replace('cartella', ''));
            if (folderNum >= 2 && folderNum <= 15) targetOpacity = 0.35;
            if (currentIsTG) targetOpacity = 0.22;
            filterStr = `contrast(${currentContrast}%) grayscale(100%)`;
        }

        el.className = 'montage-base-img';
        el.style.cssText = `transition:transform 12s ease-out;transform:scale(1.05);filter:${filterStr};opacity:${targetOpacity};`;
        layer.appendChild(el);
        setTimeout(() => { if (el) el.style.transform = 'scale(1.15)'; }, 50);
    }
    guiElements.montageContainer.appendChild(layer);
}

// ─── UI INTERACTIONS: AUTO-HIDE CURSOR & PROGRESS BAR ───
const progressContainer = document.getElementById('audio-progress-container');
const progressBar = document.getElementById('audio-progress');
let uiTimeout = null;

function showUI() {
    // Show normal cursor
    document.body.classList.remove('hide-cursor');
    
    // Mostra la barra audio solo se è partita l'app (currentFolderData esiste) e non siamo nell'intermezzo ("cartella0")
    if (currentFolderData && currentFolderData.cartella !== "cartella0") {
        progressContainer.classList.add('visible');
    }

    clearTimeout(uiTimeout);
    uiTimeout = setTimeout(() => {
        progressContainer.classList.remove('visible');
        // Hide native cursor after 0.8 seconds of inactivity (quasi immediato)
        document.body.classList.add('hide-cursor');
    }, 800);
}

// Mouse interaction (Desktop + Mobile fallback)
window.addEventListener('mousemove', showUI);

// Touch interaction (Mobile)
window.addEventListener('touchstart', showUI, { passive: true });
window.addEventListener('touchmove', showUI, { passive: true });
window.addEventListener('click', showUI);

// Audio Seeking Logic
progressBar.addEventListener('input', (e) => {
    progressBar.isDragging = true;
});

progressBar.addEventListener('change', (e) => {
    const a = guiElements.audioElement;
    if (a.duration && !isNaN(a.duration)) {
        a.currentTime = (progressBar.value / 100) * a.duration;
    }
    progressBar.isDragging = false;
});

