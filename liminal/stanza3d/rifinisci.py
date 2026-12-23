# ============================================================
#  LA RIFINITURA: dai PNG di Blender alle immagini del sito (webp).
#  Aggiunge i raggi del rosone nella polvere e l'alone delle luci, da'
#  a tutti gli strati la stessa curva, taglia i bordi e pesa poco.
#  python rifinisci.py <cartella dei png> [cartella di uscita]
# ============================================================
import sys, os
import numpy as np
from PIL import Image

DA = sys.argv[1]; A = sys.argv[2] if len(sys.argv) > 2 else os.path.dirname(os.path.abspath(__file__))
FORMATI = {'largo': (9.2, 6.0, 2.9, 4.0), 'alto': (2.8, 2.2, 3.2, 8.7)}   # gli stessi di stanza.py
QUALITA = {'lontano': 74, 'medio': 72, 'vicino': 70, 'lava': 60}


def leggi(f): return np.asarray(Image.open(f).convert('RGBA'), np.float32) / 255
def curva(c): c = np.clip(c, 0, 4); c = c ** 1.12 * 1.16; return np.clip(c / (1 + np.maximum(0, c - .75) * .35), 0, 1)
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
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('uint8')); f = os.path.join(A, nome + '.webp'); im.save(f, quality=q, method=6, alpha_quality=80); print('%-18s %5d x %-5d %4d KB' % (nome, *im.size, os.path.getsize(f) // 1024)); return im


for fo, (S, D, SU, GI) in FORMATI.items():
    for st in ('lontano', 'medio', 'vicino', 'lava'):
        f = os.path.join(DA, fo + '-' + st + '.png')
        if not os.path.exists(f): continue
        a = leggi(f); h, w = a.shape[:2]; ppr = w / (S + D); cx, cy = S * ppr, SU * ppr
        if st == 'lava': c = a[..., :3]; c = c + sfoca(c, ppr * .06) * 1.6 + sfoca(c, ppr * .22) * 1.2; salva(c, fo + '-lava', QUALITA[st]); continue
        c, al = a[..., :3], a[..., 3:]; g = c * al
        if st == 'lontano':
            yy, xx = np.mgrid[0:h, 0:w]; ro = (np.hypot(xx - cx, yy - cy) < ppr * 1.03)[..., None]; vivo = np.clip(c - .16, 0, 1) * ro
            # la polvere: strisce fini, cosi' i raggi non sono una nuvola
            an = np.arctan2(yy - cy, xx - cx); st2 = np.clip(.55 + .45 * np.sin(an * 23 + 1.3) * np.sin(an * 9.1 + .4) + .22 * np.sin(an * 61), 0, 1.4)[..., None]
            c = curva(c); c = 1 - (1 - c) * (1 - np.clip(raggi(vivo, cx, cy, 1.7) * st2 * (1 - ro * .90) * np.array([1.0, .50, .52]), 0, 1)); c = c + sfoca(np.clip(c - .55, 0, 1), ppr * .07) * (.9 - ro * .55) + sfoca(vivo * 1.0, ppr * .55) * (.42 - ro * .34)
            salva(c, fo + '-lontano', QUALITA[st])
        else:
            c = curva(c); lu = np.clip(c - .5, 0, 1) * al; al2 = sfoca(lu, ppr * .035); c = np.where(al > .002, c, 0) + al2 * .8; salva(np.concatenate([np.clip(c, 0, 1), al], 2), fo + '-' + st, QUALITA[st])
for nome, q in (('banco', 76), ('cornice', 76), ('tv', 76), ('gomito', 72), ('seduto', 74), ('passerella', 72)):
    f = os.path.join(DA, nome + '.png')
    if os.path.exists(f): a = leggi(f); salva(np.concatenate([curva(a[..., :3]), a[..., 3:]], 2), nome, q)
