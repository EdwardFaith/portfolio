"""Le texture ripetibili dell'hangar: metallo consumato, carbonio, lamiera a rombi.
Tutte senza giunte (il rumore nasce in frequenza, con la FFT, quindi si ripete da sé).
Uscita: kaoss3d/hangar/tex/*.webp  ·  uso: python texture.py
Il colore è quasi bianco: la tinta la mette il materiale in three.js (color × map)."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / 'hangar' / 'tex'
OUT.mkdir(parents=True, exist_ok=True)
rs = np.random.default_rng(7)


def rumore(n, beta, seed):
    """rumore frattale ripetibile: spettro 1/f^beta"""
    r = np.random.default_rng(seed)
    f = np.fft.fftfreq(n)
    fx, fy = np.meshgrid(f, f)
    k = np.sqrt(fx ** 2 + fy ** 2); k[0, 0] = 1
    sp = (r.normal(size=(n, n)) + 1j * r.normal(size=(n, n))) / k ** beta
    sp[0, 0] = 0
    a = np.real(np.fft.ifft2(sp))
    return (a - a.min()) / (a.max() - a.min())


def graffi(n, num, seed, lung=(8, 90), larg=(1, 2)):
    """graffi sottili: linee corte, un po' curve, ripetute ai bordi per restare senza giunte"""
    r = np.random.default_rng(seed)
    im = Image.new('L', (n, n), 0); d = ImageDraw.Draw(im)
    for _ in range(num):
        x, y = r.uniform(0, n, 2); a = r.uniform(0, np.pi) if r.random() < 0.5 else r.normal(0.4, 0.25)
        L = r.uniform(*lung); w = int(r.integers(larg[0], larg[1] + 1)); v = int(r.uniform(60, 255))
        pts = []
        for t in np.linspace(0, 1, 6):
            a2 = a + r.normal(0, 0.05)
            pts.append((x + np.cos(a2) * L * t, y + np.sin(a2) * L * t))
        for ox in (-n, 0, n):
            for oy in (-n, 0, n):
                d.line([(p[0] + ox, p[1] + oy) for p in pts], fill=v, width=w)
    return np.asarray(im, dtype=np.float32) / 255


def macchie(n, num, seed, rmin, rmax):
    r = np.random.default_rng(seed)
    im = Image.new('L', (n, n), 0); d = ImageDraw.Draw(im)
    for _ in range(num):
        x, y = r.uniform(0, n, 2); rad = r.uniform(rmin, rmax); v = int(r.uniform(40, 200))
        for ox in (-n, 0, n):
            for oy in (-n, 0, n):
                d.ellipse([x + ox - rad, y + oy - rad * r.uniform(0.5, 1.5), x + ox + rad, y + oy + rad], fill=v)
    im = im.filter(ImageFilter.GaussianBlur(rmax * 0.6))
    return np.asarray(im, dtype=np.float32) / 255


def normale(h, forza):
    """mappa normale dall'altezza (differenze centrali, con il giro ai bordi)"""
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * forza
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * forza
    nz = np.ones_like(h)
    l = np.sqrt(dx ** 2 + dy ** 2 + nz ** 2)
    return np.stack([(-dx / l) * 0.5 + 0.5, (dy / l) * 0.5 + 0.5, nz / l * 0.5 + 0.5], -1)


def salva(nome, a, q=88):
    a = np.clip(a, 0, 1)
    if a.ndim == 2: a = np.stack([a] * 3, -1)
    Image.fromarray((a * 255).astype(np.uint8)).save(OUT / f'{nome}.webp', quality=q, method=6)
    print('scritta', nome)


def metallo(n=1024):
    """vernice industriale consumata su acciaio: macchie di sporco, colature, graffi lucidi"""
    base = rumore(n, 1.15, 1)
    fine = rumore(n, 0.6, 2)
    sporco = macchie(n, 60, 3, 10, 60) * rumore(n, 1.4, 4)
    g = graffi(n, 450, 5)
    g2 = graffi(n, 120, 6, lung=(40, 220), larg=(1, 3))
    # colature verticali di sporco
    col = np.zeros((n, n), np.float32); r = np.random.default_rng(8)
    for _ in range(70):
        x = int(r.uniform(0, n)); y0 = int(r.uniform(0, n)); L = int(r.uniform(60, 400)); w = int(r.uniform(2, 9))
        for k in range(L):
            yy = (y0 + k) % n; a = (1 - k / L) * r.uniform(0.05, 0.3)
            col[yy, np.arange(x - w, x + w) % n] += a
    col = np.asarray(Image.fromarray((np.clip(col, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2)), np.float32) / 255
    alb = 0.78 + 0.12 * (base - 0.5) + 0.06 * (fine - 0.5) - 0.35 * sporco - 0.25 * col + 0.22 * np.maximum(g, g2 * 0.8)
    rough = 0.55 + 0.18 * (base - 0.5) + 0.2 * sporco + 0.1 * col - 0.35 * np.maximum(g, g2)
    met = np.ones_like(rough)
    salva('metallo_col', alb)
    salva('metallo_orm', np.stack([np.ones_like(rough), rough, met], -1))   # R occlusione (1), G ruvidità, B metallo
    h = 0.6 * fine + 0.4 * base - 0.6 * g - 0.4 * g2
    salva('metallo_nor', normale(np.asarray(Image.fromarray((h * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8)), np.float32) / 255, 2.2))


def carbonio(n=512):
    """twill 2x2 di fibra di carbonio, con la trama che luccica in due direzioni"""
    cell = n // 16
    y, x = np.mgrid[0:n, 0:n]
    u = (x % cell) / cell; v = (y % cell) / cell
    i = x // cell; j = y // cell
    trama = ((i + j) // 2) % 2 == 0
    fibra = np.where(trama, np.sin(u * np.pi), np.sin(v * np.pi)) ** 0.6
    lucido = np.where(trama, 0.85 + 0.15 * np.sin(v * np.pi * 7), 0.85 + 0.15 * np.sin(u * np.pi * 7))
    alb = 0.25 + 0.55 * fibra * lucido + 0.05 * (rumore(n, 1.0, 11) - 0.5)
    rough = 0.32 + 0.25 * (1 - fibra)
    salva('carbonio_col', alb)
    salva('carbonio_orm', np.stack([np.ones_like(rough), rough, np.zeros_like(rough) + 0.2], -1))
    salva('carbonio_nor', normale(fibra.astype(np.float32), 1.6))


def lamiera(n=1024):
    """lamiera mandorlata (a rombi) del pavimento, consumata dove si cammina"""
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    passo = n / 16
    i = np.floor(x / passo); j = np.floor(y / passo)
    cx = x - (i + 0.5) * passo; cy = y - (j + 0.5) * passo
    ang = np.where((i + j) % 2 == 0, 0.785, -0.785)
    ca, sa = np.cos(ang), np.sin(ang)
    a = cx * ca - cy * sa; b = cx * sa + cy * ca
    h = np.clip(1 - (a / (passo * 0.4)) ** 2 - (b / (passo * 0.1)) ** 2, 0, 1) ** 0.5
    usura = rumore(n, 1.3, 21)
    g = graffi(n, 650, 22, lung=(10, 120))
    sporco = macchie(n, 80, 23, 8, 50) * rumore(n, 1.2, 24)
    alb = 0.62 + 0.18 * h * usura + 0.1 * (usura - 0.5) - 0.3 * sporco + 0.18 * g
    rough = 0.6 - 0.25 * h * usura + 0.2 * sporco - 0.25 * g
    salva('lamiera_col', alb)
    salva('lamiera_orm', np.stack([np.ones_like(rough), rough, np.ones_like(rough)], -1))
    salva('lamiera_nor', normale(h - 0.3 * g, 3.0))


def cemento(n=1024):
    """cemento lisciato con le macchie d'olio, per le lastre del pavimento"""
    a = rumore(n, 1.25, 31); b = rumore(n, 0.75, 32)
    olio = macchie(n, 30, 33, 20, 90) * rumore(n, 1.5, 34)
    g = graffi(n, 500, 35, lung=(10, 80))
    alb = 0.55 + 0.2 * (a - 0.5) + 0.08 * (b - 0.5) - 0.38 * olio + 0.1 * g
    rough = 0.72 + 0.12 * (a - 0.5) - 0.45 * olio - 0.15 * g
    salva('cemento_col', alb)
    salva('cemento_orm', np.stack([np.ones_like(rough), rough, np.zeros_like(rough)], -1))
    salva('cemento_nor', normale(0.7 * b + 0.3 * a - 0.4 * g, 1.6))


if __name__ == '__main__':
    metallo(); carbonio(); lamiera(); cemento()
