"""Dalle foto di Blender (vista.py, scrivania.py) alle immagini del sito: liminal/scrivania/*.webp
   python tools/liminal-forgia/monta.py largo|alto ["-p" per le prove piccole]
   La mappa si fa con  MASCHERA=1 python tools/liminal-forgia/vista.py largo 1200 8"""
import tempfile, os
import sys, os
import numpy as np
from PIL import Image, ImageFilter
T = (os.environ.get('LIMINAL_TMP') or os.path.join(tempfile.gettempdir(), 'liminal')) + '/'; FMT = sys.argv[1]; P = sys.argv[2] if len(sys.argv) > 2 else ''; FUORI = 'liminal/scrivania/'
def salva(im, nome, q, **k): f = f'{FUORI}{nome}-{FMT}.webp'; im.save(f, quality=q, method=6, **k); print(f, im.size, os.path.getsize(f) // 1024, 'KB')
v = np.asarray(Image.open(f'{T}vista-{FMT}{P}.png').convert('RGB')).astype('f') / 255
v = np.clip(v, 0, 1); lum = v.max(2, keepdims=True); v = v * (1 - .10 * (1 - lum) ** 2)              # il buio un filo piu' buio: la foschia non deve essere grigia
salva(Image.fromarray((v * 255 + .5).astype('u1')), 'vista', 84)
salva(Image.open(f'{T}maschera-{FMT}.png').convert('RGB'), 'maschera', 78)
l = Image.open(f'{T}luce-{FMT}{P}.png').convert('RGBA'); a = l.getchannel('A'); c = l.convert('RGB'); A = np.asarray(a).astype('f')[..., None] / 255; C = np.asarray(c).astype('f')
# sotto al trasparente si allarga il colore del bordo: senza, attorno alle cose resta un filo nero
P_, W_ = C * (A > .5), (A > .5).astype('f'); pieno = P_.copy(); fatto = W_.copy()
for r in (2, 5, 12, 40):
    s = [np.asarray(Image.fromarray((x).astype('u1')).filter(ImageFilter.GaussianBlur(r))).astype('f') for x in (P_, np.repeat(W_ * 255, 3, 2))]; q = np.clip(s[0] / np.maximum(s[1] / 255, .004), 0, 255) * (s[1] > 2); m = (fatto < .5) & (s[1][..., :1] > 2); pieno = np.where(m, q, pieno); fatto = np.where(m, 1, fatto)
C = np.where(A > .5, C, pieno); salva(Image.merge('RGBA', (*Image.fromarray(np.clip(C, 0, 255).astype('u1')).split(), a)), 'luce', 86, exact=True)
m = Image.open(f'{T}monitor-{FMT}{P}.png').convert('RGB'); m = m.resize((round(m.width * .6), round(m.height * .6)), Image.LANCZOS); salva(m, 'monitor', 82)
