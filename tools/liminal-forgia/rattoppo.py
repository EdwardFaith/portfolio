"""Un pezzo solo della scrivania rifatto (BORDO in scrivania.py) incollato sopra alle immagini che ci sono gia':
   python tools/liminal-forgia/rattoppo.py largo|alto x0,x1,y0,y1      -> <TMP>/luce-<formato>.png e monitor-<formato>.png interi, poi monta.py"""
import sys, os, tempfile
import numpy as np
from PIL import Image
T = (os.environ.get('LIMINAL_TMP') or os.path.join(tempfile.gettempdir(), 'liminal')) + '/'; FMT = sys.argv[1]; x0, x1, y0, y1 = map(float, sys.argv[2].split(','))
for nome in ('luce', 'monitor'):
    n = Image.open(f'{T}{nome}-{FMT}.png').convert('RGBA'); v = Image.open(f'liminal/scrivania/{nome}-{FMT}.webp').convert('RGBA').resize(n.size, Image.LANCZOS); W, H = n.size
    a, b, c, d = round(x0 * W) + 2, round(x1 * W) - 2, round((1 - y1) * H) + 2, round((1 - y0) * H) - 2; N, O = np.asarray(n).astype('f'), np.asarray(v).astype('f').copy()
    # il bordo del pezzo sfuma in quello che c'era: 14 pixel
    m = np.zeros((H, W), 'f'); m[c:d, a:b] = 1; yy, xx = np.mgrid[0:H, 0:W]; m *= np.clip(np.minimum(np.minimum(xx - a, b - xx), np.minimum(yy - c, d - yy)) / 14, 0, 1); m = m[..., None]
    if nome == 'luce': P, Q = np.concatenate([N[..., :3] * N[..., 3:] / 255, N[..., 3:]], 2), np.concatenate([O[..., :3] * O[..., 3:] / 255, O[..., 3:]], 2); R = P * m + Q * (1 - m); A = R[..., 3:]; R = np.concatenate([np.where(A > 1, R[..., :3] * 255 / np.maximum(A, 1), 0), A], 2)
    else: R = N * m + O * (1 - m); R[..., 3] = 255
    Image.fromarray(np.clip(R + .5, 0, 255).astype('u1')).save(f'{T}{nome}-{FMT}.png'); print(nome, FMT, W, H)
