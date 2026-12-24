"""Le tavole della mostra nel corridoio di liminal.exe (liminal/corridoio.js): i quadri sui muri e gli schermi delle sezioni.
Uso, dalla cartella del sito:  python3 tools/mostra-liminal.py fotogramma-radio.png foto-desktop.png
Scrive liminal/mostra/{quadri,schermi}-{2048,1024}.webp. L'ordine degli schermi e' quello di SALE in liminal/avvio.js."""
import sys, glob, os
from PIL import Image, ImageOps
os.makedirs('liminal/mostra', exist_ok=True)
R = sorted(glob.glob('RadioKaoSs/immagini/*'))
QUADRI = ['illustrazioni/' + n for n in ['3.jpeg', '4.png', '5.jpg', '6.jpg', '9.png', '10.png', '11.jpeg', '12.jpeg', '13.png', '14.jpg', '15.jpg', 'impegno.jpeg', 'pasaggio.jpeg', 'simboli.jpeg', 'whisky.jpeg']] + [R[5]]
SCHERMI = [('immagini/io.png', .38), (sys.argv[1], .4), (R[20], .5), ('immagini/2.jpeg', .5), ('immagini/lucidus_red_man.jpg', .3), ('illustrazioni/9.png', .4), (sys.argv[2], .5), ('illustrazioni/14.jpg', .5)]
def tavola(voci, col, righe, larg, alt, nome):
    o = Image.new('RGB', (2048, 2048)); cw, ch = 2048 // col, 2048 // righe
    for i, (f, y) in enumerate(voci):
        a = Image.open(f); a = Image.alpha_composite(Image.new('RGBA', a.size, (0, 0, 0, 255)), a.convert('RGBA')).convert('RGB')
        o.paste(ImageOps.fit(a, (larg, alt), Image.LANCZOS, centering=(.5, y)).resize((cw, ch), Image.LANCZOS), ((i % col) * cw, (i // col) * ch))
    for m, q in ((2048, 74), (1024, 72)): o.resize((m, m), Image.LANCZOS).save(f'liminal/mostra/{nome}-{m}.webp', quality=q, method=6)
tavola([(f, .4) for f in QUADRI], 4, 4, 840, 520, 'quadri')
tavola(SCHERMI, 2, 4, 1280, 720, 'schermi')
