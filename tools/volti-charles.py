# ============================================================
#  I VOLTI DI CHARLES PER GLI SCHERMI (museo/volti-charles.webp)
#  Prende le 81 pose della testa 3D (riga_colonna.png: 3 altezze x 3
#  palpebre, 9 sguardi; si fotografano da audio/prova-faccia.html) e ne
#  fa un'immagine sola in tre inchiostri: nero, bianco, rosso.
#  Il contrasto si alza zona per zona, cosi' rughe, ciglia, denti e
#  capelli restano leggibili anche quando diventano lettere.
#     python tools/volti-charles.py cartella-pose museo/volti-charles.webp
# ============================================================
import sys
import numpy as np
from PIL import Image, ImageFilter
F = 256
def sfoca(a, r): return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)), float) / 255
def posa(p):
    im = Image.open(p).convert('RGB').resize((F, F), Image.LANCZOS); a = np.asarray(im, float) / 255; r, g, b = a[..., 0], a[..., 1], a[..., 2]; mx = a.max(2) + 1e-4
    l = .30 * r + .55 * g + .15 * b; giallo = np.clip(((g - b) / mx - .45) * 4, 0, 1) * (r > .35); rosso = np.clip(((r - np.maximum(g, b)) / mx - .33) * 4.5, 0, 1) * (mx > .22)
    m, w = sfoca(l, 14), sfoca(l, 1.6); d = .5 + (l - m) * 1.35 + (m - .42) * .95 + (l - w) * 2.4   # contrasto locale, piu' il segno sottile
    d = np.clip((d - .10) / 1.0, 0, 1) ** 1.3; d *= np.clip(mx * 5, 0, 1); k = np.clip(giallo * 1.2 + rosso, 0, 1); k = np.minimum(k, 1); v = np.clip(d * (1 - k) + k * np.clip(.38 + d * .62, 0, 1), 0, 1)
    out = np.stack([v, v * (1 - k * .93), v * (1 - k * .93)], 2); return Image.fromarray((np.clip(out, 0, 1) * 255).astype('uint8'))
if __name__ == '__main__':
    T = Image.new('RGB', (F * 9, F * 9))
    for r in range(9):
        for c in range(9): T.paste(posa(f'{sys.argv[1]}/{r}_{c}.png'), (c * F, r * F))
    T.save(sys.argv[2], quality=52, method=6)
