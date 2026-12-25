# ============================================================
#  LA RIFINITURA: dai PNG di cattedrale.py alle immagini del sito (webp).
#  I raggi del rosone nella polvere, l'alone delle luci, la luce giusta
#  per ogni pezzo, e pochi KB.
#  python rifinisci.py <cartella dei png> [cartella di uscita]
# ============================================================
import sys, os
import numpy as np
from PIL import Image

DA = sys.argv[1]; A = sys.argv[2] if len(sys.argv) > 2 else os.path.dirname(os.path.abspath(__file__))
FORMATI = {'largo': (3.1, 3.1, 1.02, 1.85), 'alto': (1.35, 1.35, 1.75, 3.25)}   # gli stessi di cattedrale.py


def leggi(f): return np.asarray(Image.open(f).convert('RGBA'), np.float32) / 255
def liscio(x, a, b): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
def curva(c, luce=1.0, nero=.010):   # piu' luce ai chiari, e i neri restano neri
    c = np.maximum(0, c - nero) * luce; return np.clip(c / (1 + np.maximum(0, c - .72) * .40), 0, 1)
def sfoca(a, r):
    """sfocatura morbida: tre medie mobili di fila, per righe e per colonne (veloce anche con raggi grandi)"""
    n = max(1, int(round(r)))
    for asse in (0, 1):
        for _ in range(3):
            q = np.pad(a, [(n + 1, n) if k == asse else (0, 0) for k in range(3)], 'edge').cumsum(asse, dtype=np.float64)
            a = ((np.take(q, range(2 * n + 1, q.shape[asse]), asse) - np.take(q, range(0, q.shape[asse] - 2 * n - 1), asse)) / (2 * n + 1)).astype(np.float32)
    return a


def raggi(luce, cx, cy, quanto=1.0, passi=44):
    """la luce tirata via dal centro del rosone: ogni passo la stessa immagine, un po' piu' grande"""
    h, w = luce.shape[:2]; k = 4; p = Image.fromarray((np.clip(luce, 0, 1) * 255).astype('uint8')).resize((w // k, h // k), Image.BILINEAR); out = np.zeros((h // k, w // k, 3), np.float32); tot = 0
    for i in range(passi):
        z = 1 + (i / passi) ** 1.3 * 3.4; peso = (1 - i / passi) ** 1.5; q = p.transform(p.size, Image.AFFINE, (1 / z, 0, cx / k * (1 - 1 / z), 0, 1 / z, cy / k * (1 - 1 / z)), Image.BILINEAR); out += np.asarray(q, np.float32) / 255 * peso; tot += peso
    out = sfoca(out / tot, 2); return np.stack([np.asarray(Image.fromarray(out[..., i]).resize((w, h), Image.BICUBIC)) for i in range(3)], 2) * quanto


def salva(a, nome, q):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('uint8')); f = os.path.join(A, nome + '.webp'); im.save(f, quality=q, method=6, alpha_quality=80); print('%-14s %5d x %-5d %4d KB' % (nome, *im.size, os.path.getsize(f) // 1024))
def ce(n): return os.path.exists(os.path.join(DA, n + '.png'))
def png(n): return leggi(os.path.join(DA, n + '.png'))
def alone(c, r, soglia=.5): return sfoca(np.clip(c - soglia, 0, 1), r)


for fo, (S, D, SU, GI) in FORMATI.items():
    if ce(fo + '-lontano'):
        c = png(fo + '-lontano')[..., :3]; h, w = c.shape[:2]; ppr = w / (S + D); cx, cy = S * ppr, SU * ppr; yy, xx = np.mgrid[0:h, 0:w]; d = np.hypot(xx - cx, yy - cy) / ppr
        ro = (d < 1.0)[..., None]; vivo = np.clip(c - .14, 0, 1) * ro
        # fuori dal rosone la pietra affonda nel buio, piu' ci si allontana
        buio = 1 - .62 * liscio(d, 1.0, 2.9)[..., None] * (1 - .55 * liscio((yy - cy) / ppr, .75, 1.3)[..., None])
        c = curva(c, 1.08) * np.where(ro, 1, buio)
        an = np.arctan2(yy - cy, xx - cx); strisce = np.clip(.5 + .5 * np.sin(an * 24) * np.sin(an * 9.1 + .4) + .20 * np.sin(an * 61), 0, 1.4)[..., None]   # la polvere: raggi fini, non una nuvola
        c = 1 - (1 - c) * (1 - np.clip(raggi(vivo, cx, cy, 1.05) * strisce * (1 - ro * .92) * np.array([1.0, .34, .28]), 0, 1))
        c = c + alone(c, ppr * .06) * .6 + sfoca(vivo, ppr * .20) * np.array([.55, .16, .12])
        salva(c, fo + '-lontano', 76)
    if ce(fo + '-cavi'): a = png(fo + '-cavi'); salva(np.concatenate([curva(a[..., :3], 1.9), a[..., 3:]], 2), fo + '-cavi', 70)
for nome, luce, q in (('altare', 2.0, 76), ('torre', 2.1, 74), ('cornice', 1.5, 80)):
    if ce(nome):
        a = png(nome); c, al = curva(a[..., :3], luce), a[..., 3:]
        if nome == 'altare': k = al.shape[1] / 3.3; c = c * (1 - .55 * liscio(np.abs(np.arange(al.shape[1]) / k - 1.65), 1.0, 1.62)[None, :, None]); al = al * (1 - liscio(np.abs(np.arange(al.shape[1]) / k - 1.65), 1.44, 1.65)[None, :, None])   # ai lati si perde nel nero
        c = c + alone(c * al, a.shape[1] * .004) * .8; salva(np.concatenate([np.clip(c, 0, 1), al], 2), nome, q)
if ce('altare-neon'):
    c = png('altare-neon')[..., :3]; p = c.shape[1] / 3.3; c = curva(c, 1.15, .004) * np.array([1.0, .82, .74]); salva(c + sfoca(c, p * .012) * np.array([.8, .22, .15]) + sfoca(c, p * .06) * np.array([1.0, .22, .15]), 'altare-neon', 72)   # il rosso resta rosso
