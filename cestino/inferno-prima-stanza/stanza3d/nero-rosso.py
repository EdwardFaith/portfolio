# ============================================================
#  NERO E ROSSO: porta le immagini della stanza dal magenta ai colori
#  di liminal.exe (nero, rosso #c4211c, osso). Si lancia UNA volta sui
#  webp appena usciti da rifinisci.py: rilanciarlo scurisce ancora.
#  python nero-rosso.py <cartella dei webp> <cartella di uscita>
# ============================================================
import sys, os, glob
import numpy as np
from PIL import Image

DA, A = sys.argv[1], sys.argv[2]
def liscio(x, a, b): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
def rosso(c):
    """c da 0 a 1. Ogni colore acceso diventa rosso della stessa forza; bianchi e grigi restano osso; le ombre vanno al nero"""
    hi, lo = c.max(-1), c.min(-1); s = (hi - lo) / np.maximum(hi, 1e-4)
    k = liscio(s, .12, .42)[..., None]
    osso = hi[..., None] * np.array([1.0, .93, .85])
    fuoco = np.stack([hi, hi * (.10 + .34 * np.clip(hi - .55, 0, 1) * (1 - s)), hi * .085], -1)
    out = osso * (1 - k) + fuoco * k
    l = out.max(-1, keepdims=True); return np.clip(out * (.52 + .48 * liscio(l, .10, .72)), 0, 1)
for f in sorted(glob.glob(os.path.join(DA, '*.webp'))):
    im = Image.open(f); m = im.mode; a = np.asarray(im.convert('RGBA'), np.float32) / 255
    o = np.concatenate([rosso(a[..., :3]), a[..., 3:]], 2); o = Image.fromarray((o * 255 + .5).astype('uint8'))
    if m != 'RGBA': o = o.convert('RGB')
    o.save(os.path.join(A, os.path.basename(f)), quality=78, method=6, alpha_quality=80)
