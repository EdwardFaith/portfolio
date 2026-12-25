"""I disegni appesi nel corridoio di liminal.exe: 16 illustrazioni in una tavola 4x4 (la legge shader.js).
Uso, dalla cartella del sito:  python3 tools/corridoio-forgia/quadri.py   poi forgia.cjs e monta.sh"""
import glob
from PIL import Image, ImageOps
R = sorted(glob.glob('RadioKaoSs/immagini/*'))
QUADRI = ['illustrazioni/' + n for n in ['3.jpeg', '4.png', '5.jpg', '6.jpg', '9.png', '10.png', '11.jpeg', '12.jpeg', '13.png', '14.jpg', '15.jpg', 'impegno.jpeg', 'pasaggio.jpeg', 'simboli.jpeg', 'whisky.jpeg']] + [R[5]]
def tavola(voci, col, righe, larg, alt, nome):
    o = Image.new('RGB', (2048, 2048)); cw, ch = 2048 // col, 2048 // righe
    for i, (f, y) in enumerate(voci):
        a = Image.open(f); a = Image.alpha_composite(Image.new('RGBA', a.size, (0, 0, 0, 255)), a.convert('RGBA')).convert('RGB')
        o.paste(ImageOps.fit(a, (larg, alt), Image.LANCZOS, centering=(.5, y)).resize((cw, ch), Image.LANCZOS), ((i % col) * cw, (i // col) * ch))
    o.save(f'tools/corridoio-forgia/{nome}.webp', quality=74, method=6)
tavola([(f, .4) for f in QUADRI], 4, 4, 840, 520, 'quadri')
