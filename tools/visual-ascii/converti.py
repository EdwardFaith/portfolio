#!/usr/bin/env python3
"""
LE VISUAL IN SIMBOLI: un video diventa una sequenza di fotogrammi fatti di caratteri
(! ? ' , . : ; @ # ...), leggerissima, che il montatore (audio/) monta come i disegni.

  python3 tools/visual-ascii/converti.py VIDEO [VIDEO ...] [--colonne 240] [--fps 12]
                                          [--max 8] [--min 1.2] [--soglia 0.3] [--umore inquieto]

Per ogni video:
  1. trova i tagli (dove cambia l'inquadratura, ffmpeg scene detection)
  2. ogni scena troppo lunga si spezza in pezzi di al massimo --max secondi
     (cosi' non intasa il montaggio); le scene piu' corte di --min si buttano
  3. ogni pezzo diventa audio/visual/<nome>-<k>.json.gz  (fotogrammi di testo, compressi)
  4. audio/visual/indice.js elenca tutte le visual: il montatore le legge da li'
Servono ffmpeg, python3, numpy e Pillow.
"""
import sys, os, re, json, glob, gzip, hashlib, shutil, subprocess, tempfile, argparse, unicodedata
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

QUI = os.path.dirname(os.path.abspath(__file__))
DEST = os.path.normpath(os.path.join(QUI, '..', '..', 'audio', 'visual'))
RAMPA = " .'`,:;!i?I1l7)(/\\|tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$"


def font_mono():
    for f in ['/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 'C:/Windows/Fonts/consola.ttf', '/System/Library/Fonts/Menlo.ttc']:
        if os.path.exists(f):
            return ImageFont.truetype(f, 20)
    return ImageFont.load_default()


def rampa_ordinata():
    font = font_mono()
    def dens(c):
        im = Image.new('L', (12, 24)); ImageDraw.Draw(im).text((0, 0), c, font=font, fill=255)
        return np.asarray(im).mean()
    r = sorted(set(RAMPA), key=dens)
    d = np.array([dens(c) for c in r]); d = (d - d.min()) / (d.max() - d.min())
    return r, d


def nome_pulito(p):
    n = os.path.splitext(os.path.basename(p))[0]
    n = unicodedata.normalize('NFKD', n).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', n).strip('-') or 'visual'


def durata(p):
    o = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout.strip()
    return float(o or 0)


def tagli(p, soglia):
    o = subprocess.run(['ffmpeg', '-hide_banner', '-i', p, '-vf', "select='gt(scene,%s)',showinfo" % soglia, '-f', 'null', '-'], capture_output=True, text=True).stderr
    return [float(x) for x in re.findall(r'pts_time:([0-9.]+)', o)]


def pezzi(dur, cuts, mx, mn):
    bordi = [0.0] + [c for c in cuts if 0.05 < c < dur - 0.05] + [dur]
    out = []
    for a, b in zip(bordi, bordi[1:]):
        if b - a < mn:
            continue
        n = max(1, int(np.ceil((b - a) / mx)))
        passo = (b - a) / n
        out += [(a + i * passo, a + (i + 1) * passo) for i in range(n)]
    return out


def converti_frame(im, cols, rampa, D):
    im = im.convert('L')
    rows = max(1, int(round(cols * im.height / im.width * 0.5)))
    sm = im.resize((cols, rows), Image.LANCZOS)
    a = np.asarray(sm).astype(float) / 255
    bl = np.asarray(sm.filter(ImageFilter.GaussianBlur(cols / 40))).astype(float) / 255
    ed = np.asarray(sm.filter(ImageFilter.FIND_EDGES)).astype(float) / 255
    a = np.clip(0.62 * a ** 1.15 + 1.1 * (a - bl) + 0.45 * ed, 0, 1)   # chiaroscuro + dettagli + contorni
    idx = np.abs(a[..., None] - D[None, None, :]).argmin(-1)
    return '\n'.join(''.join(rampa[i] for i in r).rstrip() for r in idx), rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('video', nargs='+')
    ap.add_argument('--colonne', type=int, default=240)
    ap.add_argument('--fps', type=float, default=12)
    ap.add_argument('--max', type=float, default=8, help='secondi massimi di un pezzo')
    ap.add_argument('--min', type=float, default=1.2, help='le scene piu corte si buttano')
    ap.add_argument('--soglia', type=float, default=0.3, help='quanto deve cambiare l immagine per dire che e un taglio')
    ap.add_argument('--umore', default='inquieto', choices=['calmo', 'inquieto', 'violento'])
    ap.add_argument('--nome', default=None, help='il nome (se c e un video solo)')
    g = ap.parse_args()
    os.makedirs(DEST, exist_ok=True)
    rampa, D = rampa_ordinata()
    for p in g.video:
        base = g.nome if (g.nome and len(g.video) == 1) else nome_pulito(p)
        dur = durata(p)
        pz = pezzi(dur, tagli(p, g.soglia), g.max, g.min)
        print('%s: %.1fs, %d pezzi' % (base, dur, len(pz)))
        for k, (a, b) in enumerate(pz, 1):
            tmp = tempfile.mkdtemp()
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-ss', '%.3f' % a, '-t', '%.3f' % (b - a), '-i', p,
                            '-vf', 'fps=%s,scale=%d:-2:flags=lanczos' % (g.fps, g.colonne * 4), os.path.join(tmp, '%05d.png')], check=True)
            frames, rows = [], 0
            for f in sorted(glob.glob(os.path.join(tmp, '*.png'))):
                t, rows = converti_frame(Image.open(f), g.colonne, rampa, D)
                frames.append(t)
            shutil.rmtree(tmp)
            if not frames:
                continue
            nome = '%s-%d' % (base, k)
            dati = {'nome': nome, 'fonte': os.path.basename(p), 'da': round(a, 2), 'a': round(b, 2),
                    'fps': g.fps, 'cols': g.colonne, 'rows': rows, 'umore': g.umore, 'frames': frames}
            # compresso: il browser lo apre da solo (DecompressionStream), e pesa 4-5 volte meno
            raw = json.dumps(dati, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
            with open(os.path.join(DEST, nome + '.json.gz'), 'wb') as fh:
                fh.write(gzip.compress(raw, 9, mtime=0))
            print('  %s  %.1f-%.1fs  %d fotogrammi  %d KB' % (nome, a, b, len(frames), os.path.getsize(os.path.join(DEST, nome + '.json.gz')) // 1024))
    indice()


def indice():
    voci = []
    for f in sorted(glob.glob(os.path.join(DEST, '*.json.gz'))):
        with gzip.open(f, 'rt', encoding='utf-8') as fh:
            d = json.load(fh)
        with open(f, 'rb') as fh:
            firma = hashlib.sha1(fh.read()).hexdigest()[:10]   # cambia se il file cambia: il montatore riscarica solo quelli
        voci.append({'n': 'a:' + d['nome'], 'file': os.path.basename(f), 'nome': d['nome'].replace('-', ' '),
                     'umore': d.get('umore', 'inquieto'), 'durata': round(len(d['frames']) / d['fps'], 2),
                     'kb': os.path.getsize(f) // 1024 + 1, 'firma': firma})
    with open(os.path.join(DEST, 'indice.js'), 'w', encoding='utf-8') as fh:
        fh.write('/* LE VISUAL IN SIMBOLI: scritto da tools/visual-ascii/converti.py, non toccarlo a mano */\n')
        fh.write('window.VISUAL_ASCII = ' + json.dumps(voci, ensure_ascii=False, indent=1) + ';\n')
    print('indice: %d visual' % len(voci))


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == '--indice':
        indice()
    else:
        main()
