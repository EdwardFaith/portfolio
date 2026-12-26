"""La trama delle superfici del corridoio: tre disegni in bianco e nero, uno per colore (rosso: la carta da parati, fatta di lettere e di occhi;
verde: le mattonelle bagnate; blu: la grana del legno e dell'intonaco). Un quadrato vale 1.6 metri e si ripete senza giunte.
Fa anche liminal/quadri.webp: i disegni appesi, 4 x 4.   python3 tools/liminal-forgia/trama.py"""
import tempfile, os
import numpy as np, random, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
N = 1536; rs = np.random.RandomState(5); random.seed(5)
def rumore(f, ott=5, ax=(1, 1)):        # rumore che si richiude
    F = np.fft.fft2(rs.randn(N, N)); y, x = np.meshgrid(np.fft.fftfreq(N) * N * ax[1], np.fft.fftfreq(N) * N * ax[0], indexing='ij'); r = np.hypot(x, y); k = 1 / (1 + (r / f) ** 2) ** 1.0; k[r > f * 2 ** ott] = 0; a = np.real(np.fft.ifft2(F * k)); a -= a.mean(); return a / a.std()
def cl(a): return np.clip(a, 0, 1)
# --- la carta: un damasco di occhi e foglie, e dentro sono tutte lettere
u, v = np.meshgrid((np.arange(N) + .5) / N, (np.arange(N) + .5) / N)
def motivo(u, v):
    x, y = (u % 1) * 2 - 1, (v % 1) * 2 - 1; o = np.zeros_like(x)
    ap = .62; m = 1 - (x / ap) ** 2; bordo = np.where(m > 0, .30 * np.maximum(m, 0) ** .8, 0); d = np.abs(np.abs(y) - bordo); o = np.maximum(o, (np.abs(x) < ap) * np.exp(-(d / .035) ** 2)); r = np.hypot(x, y); o = np.maximum(o, np.exp(-((r - .21) / .035) ** 2)); o = np.maximum(o, (r < .10) * 1.)
    for k in range(-4, 5):                 # le ciglia che diventano foglie
        bx = k * .135; by = .30 * max(0, 1 - (bx / ap) ** 2) ** .8 + .04; L = .30 - abs(k) * .022; an = k * .16
        for s in (1, -1):
            px, py = x - bx, y * s - by; t = cl((px * math.sin(an) + py * math.cos(an)) / L); q = np.abs(px * math.cos(an) - py * math.sin(an) - .05 * k / 4 * t * t); o = np.maximum(o, (q < .030 * np.sin(np.pi * cl(t * .93 + .04)) + .004) * (t > 0) * (t < 1) * .95)
    for sx in (-1, 1):                     # i viticci che legano un occhio all'altro
        t = (y + 1) / 2; cx = sx * (.80 + .13 * np.cos(t * 2 * np.pi)); o = np.maximum(o, np.exp(-((x - cx) / .020) ** 2) * .9)
    return o
M = np.maximum(motivo(u * 2, v * 2), motivo(u * 2 + .5, v * 2 + .5) * (np.hypot(((u * 2 + .5) % 1) - .5, ((v * 2 + .5) % 1) - .5) < .21))
G = '0123456789ABCDEFKLMNOPRSTUXZ<>/\\|=+*#%&$?{}[]'; CO, RI = 120, 76; cw, ch = N / CO, N / RI; S = 2
T = Image.new('L', (N * S, N * S), 0); D = ImageDraw.Draw(T); fo = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf', int(ch * S * .92))
MM = np.asarray(Image.fromarray((M * 255).astype('u1')).resize((CO, RI), Image.BOX)) / 255.
for j in range(RI):
    for i in range(CO): D.text(((i + .5) * cw * S, (j + .5) * ch * S), random.choice(G), font=fo, fill=int(255 * min(1, .17 + 1.25 * MM[j, i])), anchor='mm')
L = np.asarray(T.resize((N, N), Image.LANCZOS)) / 255.
mac = rumore(5, 4); gr = rumore(120, 3); 
# il damasco e' velluto: la figura e' piena, col bordo tagliato netto, e solo da vicino ci si leggono dentro le lettere. Il fondo ha un rigato
# sottile, le strisce della carta si toccano ogni 80 cm e in qualche punto la carta e' consumata fino al muro
FI = cl((M - .34) / .14); FI = FI * FI * (3 - 2 * FI); usura = cl((rumore(4, 6) - .55) / .9); rig = .5 + .5 * np.cos(u * N / 8 * 2 * np.pi); giunta = np.exp(-(np.minimum((u * 2) % 1, 1 - (u * 2) % 1) / .0035) ** 2)
R = .33 + .035 * rig * (1 - FI) + FI * (.40 + .16 * L) * (1 - .72 * usura) + .030 * gr + .040 * mac; R *= 1 - .30 * cl(rumore(3, 5) - 1.0); R *= 1 - .45 * giunta
# --- il pavimento: mattonelle 40 cm, a scacchi, venate e scheggiate
k = 4; tx, ty = (u * k) % 1, (v * k) % 1; ix, iy = (u * k).astype(int), (v * k).astype(int); tono = rs.rand(k, k)[iy, ix]; sc = (ix + iy) % 2; ve = np.abs(rumore(7, 5)); ve2 = np.abs(rumore(16, 4)); b = np.minimum(np.minimum(tx, 1 - tx), np.minimum(ty, 1 - ty)) + .003 * rumore(60, 3)
P = np.where(sc == 0, .30 + .10 * tono, .74 + .12 * tono) + .05 * rumore(40, 4); P += .13 * np.exp(-(ve / .06) ** 2) * (sc == 0) - .20 * np.exp(-(ve / .05) ** 2) * (sc == 1) - .08 * np.exp(-(ve2 / .05) ** 2); P *= 1 - .75 * np.exp(-(cl(b) / .014) ** 2); P *= 1 - .25 * cl(rumore(4, 5) - .6)
# --- la grana: lunga lungo il corridoio
B = .72 + .085 * rumore(26, 5, (.10, 1)) + .05 * rumore(90, 3, (.2, 1)) + .06 * rumore(4, 4); B *= 1 - .5 * np.exp(-(np.abs(rumore(6, 5, (.25, 1))) / .025) ** 2) * .5
Image.merge('RGB', [Image.fromarray((cl(a) * 255).astype('u1')) for a in (R, P, B)]).save('liminal/corridoio-trama.webp', quality=78, method=6)
if os.path.exists('cestino/liminal-corridoio-filmato/corridoio-forgia/quadri.webp') and '-quadri' in __import__('sys').argv: q = Image.open('cestino/liminal-corridoio-filmato/corridoio-forgia/quadri.webp').convert('RGB').resize((1280, 1280), Image.LANCZOS); q.save('liminal/quadri.webp', quality=74, method=6)
import os; print(os.path.getsize('liminal/corridoio-trama.webp'), os.path.getsize('liminal/quadri.webp')); W = Image.new('RGB', (1536, 512))
for i, a in enumerate((R, P, B)): W.paste(Image.fromarray((cl(a) * 255).astype('u1')).resize((512, 512)).convert('RGB'), (i * 512, 0))
W.save(os.path.join(tempfile.gettempdir(), 'trama.jpg'))
