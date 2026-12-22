"""LA CUCINA (Chi sono, kaoss3d/cucina.js) — il guscio e i mobili giganti rifatti in Blender, col ferro.

Le misure sono quelle di cucina.js (27 x 24, alta 16,2: tutto sei volte piu' grande di te). Le carte
gialle dei muri, le piastrelle, il soffitto e il legno laccato sono le stesse immagini del sito
(kaoss3d/tex/desktop/cucina-*.webp). Sopra, il ferro dell'hangar a misura di casa gigante: pilastri a H
negli angoli e a meta' dei muri di lato, tre travi chiodate sul soffitto, il corrente in alto, la
lamiera ondulata in basso al posto del battiscopa, i tubi che portano la corrente alla plafoniera,
al neon e alla lampadina.

Come la sala: la luce vera resta in three (la plafoniera fa le ombre, il neon sfarfalla); da qui
arrivano il colore (con l'occlusione) e la luce che rimbalza (lightMap).
Restano in cucina.js: le ante di sotto (una e' aperta: la tana del topo), il rubinetto, i fornelli,
la tana, il calendario, la tovaglia, l'inchiostro, le ossa, le scritte, i ragni, la porticina.

  blender --background --factory-startup --python cucina.py -- [--anteprima F.png --camera a,b] [--esporta CARTELLA]
"""
import bpy, bmesh, sys, os, math
QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
sys.modules.pop('attrezzi', None); sys.modules.pop('sala', None)
from attrezzi import *
from attrezzi import _bm_ob
from stanza import mat_acciaio, trave_h, chiodi, lamiera
import sala
from sala import mat_img, blocco, lin, args
from mathutils import Vector, Matrix, Euler

G = sala.G   # blocco() mette i pezzi in sala.G['guscio']
S = 6
X0, X1, Z0, Z1, H = -13.5, 13.5, -12.0, 12.0, 2.7 * S
LX, LZ = X1 - X0, Z1 - Z0
D, HB = 0.6 * S, 0.88 * S                 # i mobili bassi
XA, XB, TX0, TX1 = X0, 4.5, -4.45, -1.45  # da xa a xb; lo scomparto aperto (la tana) da TX0 a TX1
YP, HP, DP = 1.45 * S, 0.7 * S, 0.35 * S  # i pensili
LXV = -3.5                                # il lavello
TXT, TZT, TW, TD, TH = -1, 3, 1.2 * S, 0.8 * S, 0.75 * S   # il tavolo
PORTA_X = -8.0                            # la porticina, sul muro davanti
TRAVI_Z = (-6.0, 0.0, 6.0)                # le travi del soffitto (la plafoniera sta tra 0 e 6)
PILASTRI = [(X1, Z0), (X0, Z1), (X1, Z1), (X0, 0.0), (X1, 0.0)]   # l'angolo dietro i pensili no

CAMERE = {
    'porta': ((-8.0, 1.6, 9.8), (0.0, 6.0, -12.0), 18),
    'fondo': ((9.0, 3.0, 9.0), (-4.0, 6.0, -10.0), 16),
    'tavolo': ((-1.0, 1.6, 6.5), (-1.0, 3.5, -1.0), 16),
    'soffitto': ((0.0, 2.0, 8.0), (0.0, 14.0, -4.0), 14),
}


def M(nome, file, rilievo=None, forza=0.35, tinta=None):
    return mat_img(nome, f'cucina-{file}.webp', f'cucina-{rilievo}.webp' if rilievo is not None else None, forza, tinta)


def cubo(nome, mat, c, dim, facce=('+x', '-x', '+y', '-y', '+z', '-z')):
    """Una scatola come BoxGeometry di three: l'immagine intera su ogni faccia."""
    a = [c[i] - dim[i] / 2 for i in range(3)]; b = [c[i] + dim[i] / 2 for i in range(3)]

    def uvf(x, y, z, f):
        q = (x, y, z); n = [(q[i] - a[i]) / (b[i] - a[i]) for i in range(3)]
        if f in ('+y', '-y'):
            return (n[0], n[2])
        if f in ('+x', '-x'):
            return (n[2] if f == '-x' else 1 - n[2], n[1])
        return (n[0] if f == '+z' else 1 - n[0], n[1])
    return blocco(nome, mat, a, b, list(facce), uvf)


def trasforma(obs, pos, rot):
    """Porta dei pezzi fatti attorno all'origine nel posto giusto (pos e Euler XYZ come in three)."""
    C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    T = Matrix.Translation(Vector(pos)) @ Euler(rot, 'ZYX').to_matrix().to_4x4()
    Mb = C @ T @ C.inverted()
    for o in obs:
        o.data.transform(Mb)


# ================================================================== i muri, il pavimento, il soffitto
def guscio():
    mf = M('muro_fondo', 3, 7, 0.3); mv = M('muro_davanti', 12, 16, 0.3)
    ms = M('muro_sx', 21, 25, 0.3); md = M('muro_dx', 30, 34, 0.3)
    pa = M('pavimento', 36, None)
    so = M('soffitto', 37, 38, 0.25, tinta=tuple(lin(0xb0a070)))
    # come cucina.js: PlaneGeometry, la carta stirata su tutto il muro (rip = 1)
    blocco('muro_fondo', mf, (X0, 0, Z0 - 0.3), (X1, H, Z0), ['+z'], lambda x, y, z, f: ((x - X0) / LX, y / H))
    blocco('muro_davanti', mv, (X0, 0, Z1), (X1, H, Z1 + 0.3), ['-z'], lambda x, y, z, f: ((X1 - x) / LX, y / H))
    blocco('muro_sx', ms, (X0 - 0.3, 0, Z0), (X0, H, Z1), ['+x'], lambda x, y, z, f: ((Z1 - z) / LZ, y / H))
    blocco('muro_dx', md, (X1, 0, Z0), (X1 + 0.3, H, Z1), ['-x'], lambda x, y, z, f: ((z - Z0) / LZ, y / H))
    blocco('pavimento', pa, (X0, -0.01, Z0), (X1, 0, Z1), ['+y'], lambda x, y, z, f: ((x - X0) / 14.4, (Z1 - z) / 14.4))
    blocco('soffitto', so, (X0, H, Z0), (X1, H + 0.01, Z1), ['-y'], lambda x, y, z, f: ((x - X0) / LX, (z - Z0) / LZ))


# ================================================================== i mobili giganti
def mobili():
    c = G['guscio']
    lacca = M('lacca', 39); lacca2 = M('lacca2', 40); legno = M('legno_tavolo', 56)
    piano_m = materiale('piano_lavoro', lin(0x6a5a3a), 0.35)
    scuro = materiale('scuro', lin(0x0b0a08), 0.9)
    metallo = mat_sporco('metallo_cucina', lin(0x9a9690), 0.3, 0.25)
    frigo = mat_sporco('frigo', lin(0xd9d2b8), 0.4, 0.35)
    # i mobili bassi: due corpi, con lo scomparto della tana vuoto in mezzo
    for i, (a, b) in enumerate(((XA, TX0), (TX1, XB))):
        cubo(f'mobile_{i}', lacca2, ((a + b) / 2, (HB - 0.6) / 2 + 0.6, Z0 + (D - 0.3) / 2), (b - a, HB - 0.6, D - 0.3), ('+x', '-x', '+y', '-y', '+z'))
        cubo(f'zoccolo_{i}', scuro, ((a + b) / 2, 0.3, Z0 + (D - 0.9) / 2), (b - a, 0.6, D - 0.9), ('+x', '-x', '+z'))
    cubo('piano_lavoro', piano_m, ((XA + XB) / 2, HB + 0.125, Z0 + (D + 0.2) / 2), (XB - XA + 0.3, 0.25, D + 0.2), ('+x', '-x', '+y', '-y', '+z'))
    cubo('vasca', scuro, (LXV, HB + 0.26, Z0 + 1.9), (4.2, 0.1, 2.6), ('+x', '-x', '+y', '+z', '-z'))
    # i pensili, con le ante (in cucina.js ognuna era storta di un niente: qui pure)
    cubo('pensili', lacca2, ((XA + XB) / 2, YP + HP / 2, Z0 + DP / 2), (XB - XA, HP, DP), ('+x', '-x', '-y', '+y', '+z'))
    x, k = XA + 0.1, 0
    while x < XB - 2:
        o = cubo(f'pensile_anta_{k}', lacca, (0, 0, 0), (2.85, HP - 0.3, 0.12), ('+x', '-x', '+y', '-y', '+z'))
        trasforma([o], (x + 1.425, YP + HP / 2, Z0 + DP + 0.06), (0, 0, ((k * 0.37) % 1 - 0.5) * 0.02))
        x += 3.0; k += 1
    # il frigo, una torre, con la maniglia
    fz = Z0 + 0.33 * S + 0.1
    scatola('frigo', c, frigo, (0.72 * S, 1.8 * S, 0.66 * S), (9.5, 0.9 * S, fz), smusso=0.08)
    scatola('frigo_maniglia', c, metallo, (0.12, 1.6, 0.25), (9.5 - 0.36 * S + 0.6, 0.9 * S + 1.5, Z0 + 0.66 * S + 0.2), smusso=0.03)
    scatola('frigo_giunta', c, scuro, (0.72 * S - 0.1, 0.06, 0.04), (9.5, 1.2 * S, Z0 + 0.66 * S + 0.11))
    # il tavolo, ci si cammina sotto
    cubo('tavolo', legno, (TXT, TH, TZT), (TW, 0.35, TD))
    for a in (-1, 1):
        for b in (-1, 1):
            cubo(f'tavolo_gamba_{a}_{b}', legno, (TXT + a * (TW / 2 - 0.5), TH / 2, TZT + b * (TD / 2 - 0.5)), (0.42, TH, 0.42), ('+x', '-x', '+z', '-z'))
    # le sedie: una in piedi, una caduta
    SH = SW = 0.45 * S
    for nome, (x, z, ry, caduta) in (('sedia_0', (TXT - 1.5, TZT - TD / 2 - 2.2, 0.2, False)), ('sedia_1', (TXT + 5.6, TZT + 1.5, -1.4, True))):
        pz = [cubo(nome + '_seduta', legno, (0, SH, 0), (SW, 0.25, SW))]
        for a in (-1, 1):
            for b in (-1, 1):
                pz.append(cubo(f'{nome}_gamba_{a}_{b}', legno, (a * (SW / 2 - 0.2), SH / 2, b * (SW / 2 - 0.2)), (0.25, SH, 0.25)))
        pz.append(cubo(nome + '_schienale', legno, (0, SH + 0.225 * S, -SW / 2 + 0.1), (SW, 0.45 * S, 0.2)))
        trasforma(pz, (x, SW / 2 if caduta else 0, z), (0, ry, math.pi / 2 if caduta else 0))


# ================================================================== il ferro dell'hangar, a misura di casa gigante
def ferro():
    c = G['guscio']; cs = G['semplici']
    ac = mat_acciaio('acciaio_cucina', (0.05, 0.05, 0.052), 0.45)
    ac2 = mat_acciaio('acciaio_cucina_chiaro', (0.085, 0.085, 0.085), 0.5)
    la = mat_acciaio('lamiera_cucina', (0.07, 0.072, 0.075), 0.65)
    ch = []
    # ---- i pilastri a H, con la piastra a terra
    for i, (xw, zw) in enumerate(PILASTRI):
        sx = 1 if xw < 0 else -1
        sz = 0 if abs(zw) < 1 else (1 if zw < 0 else -1)
        x, z = xw + sx * 0.45, zw + sz * 0.45 if sz else zw
        trave_h(f'pilastro_{i}', c, ac, (x, 0, z), (x, H, z), alt=0.8, lar=0.85, sp=0.08, ruota=0.0 if sz else math.pi / 2)
        scatola(f'pilastro_piastra_{i}', c, ac2, (1.3, 0.08, 1.3), (x, 0.04, z), smusso=0.01)
        for k in range(1, 19):
            y = k * 0.85
            if sz:   # l'ala che guarda dentro la stanza e' quella verso z
                for dx in (-0.25, 0.25):
                    ch.append(((x + dx, y, z + sz * 0.41), (0, 0, sz)))
            else:
                for dz in (-0.25, 0.25):
                    ch.append(((x + sx * 0.41, y, z + dz), (sx, 0, 0)))
    # ---- le travi del soffitto, da un muro all'altro, con le piastre
    for i, z in enumerate(TRAVI_Z):
        trave_h(f'trave_{i}', c, ac, (X0, H - 0.55, z), (X1, H - 0.55, z), alt=1.1, lar=0.55, sp=0.07)
        for s, xw in ((1, X0 + 0.04), (-1, X1 - 0.04)):
            scatola(f'trave_piastra_{i}_{s}', c, ac2, (0.08, 1.8, 1.2), (xw, H - 0.9, z))
            for dy in (-0.6, 0.0, 0.6):
                for dz in (-0.45, 0.45):
                    ch.append(((xw + s * 0.04, H - 0.9 + dy, z + dz), (s, 0, 0)))
        for k in range(26):
            x = X0 + 0.6 + k * (LX - 1.2) / 25
            ch.append(((x, H - 1.1, z - 0.15), (0, -1, 0))); ch.append(((x, H - 1.1, z + 0.15), (0, -1, 0)))
    # ---- il corrente in alto, su tutti i muri
    yc, hc = H - 0.45, 0.4
    scatola('corrente_fondo', c, ac, (LX, hc, 0.18), (0, yc, Z0 + 0.09))
    scatola('corrente_davanti', c, ac, (LX, hc, 0.18), (0, yc, Z1 - 0.09))
    scatola('corrente_sx', c, ac, (0.18, hc, LZ), (X0 + 0.09, yc, 0))
    scatola('corrente_dx', c, ac, (0.18, hc, LZ), (X1 - 0.09, yc, 0))
    # ---- la lamiera ondulata in basso, al posto del battiscopa (le scritte cominciano a 1.2)
    hl, amp, passo = 1.0, 0.07, 0.42
    pd = 0.95 / 2 + 0.2
    lamiera('lamiera_fondo', c, la, X1 - XB, hl, ((XB + X1) / 2, 0, Z0 + 0.09), 0, passo=passo, amp=amp)   # dietro i mobili no
    lamiera('lamiera_davanti', c, la, LX, hl, (0, 0, Z1 - 0.09), math.pi, passo=passo, amp=amp, salta=(-PORTA_X - pd, -PORTA_X + pd))
    lamiera('lamiera_dx', c, la, LZ, hl, (X1 - 0.09, 0, 0), math.pi / 2, passo=passo, amp=amp)
    lamiera('lamiera_sx', c, la, LZ - D, hl, (X0 + 0.09, 0, D / 2), -math.pi / 2, passo=passo, amp=amp)
    for nome, dim, pos in (('fondo', (X1 - XB, 0.12, 0.2), ((XB + X1) / 2, hl, Z0 + 0.1)), ('dx', (0.2, 0.12, LZ), (X1 - 0.1, hl, 0)),
                           ('sx', (0.2, 0.12, LZ - D), (X0 + 0.1, hl, D / 2)),
                           ('davanti_a', (PORTA_X - pd - X0, 0.12, 0.2), ((X0 + PORTA_X - pd) / 2, hl, Z1 - 0.1)),
                           ('davanti_b', (X1 - PORTA_X - pd, 0.12, 0.2), ((PORTA_X + pd + X1) / 2, hl, Z1 - 0.1))):
        scatola(f'lamiera_bordo_{nome}', c, ac2, dim, pos)
    # ---- i tubi della corrente: alla plafoniera (sopra il tavolo), al neon (sopra il lavello), alla lampadina
    yt = H - 0.18
    for nome, (xa, xb, z) in (('plafoniera', (X1 - 0.2, TXT, TZT)), ('neon', (X0 + 0.2, LXV + 1, Z0 + 4.5)), ('lampadina', (X1 - 0.2, X1 - 3, Z1 - 3))):
        asta(f'tubo_{nome}', c, ac2, (xa, yt, z), (xb, yt, z), 0.08)
        scatola(f'tubo_{nome}_scatola', c, ac2, (0.55, 0.25, 0.55), (xb, H - 0.13, z), smusso=0.02)
        n = int(abs(xb - xa) / 2.2)
        for k in range(1, n + 1):
            scatola(f'tubo_{nome}_fascetta_{k}', c, ac, (0.12, 0.2, 0.22), (xa + (xb - xa) * k / (n + 1), H - 0.1, z))
    asta('tubo_giu', c, ac2, (X1 - 0.2, yt, TZT), (X1 - 0.2, 6.0, TZT), 0.08)
    scatola('quadro_elettrico', c, ac2, (0.2, 1.6, 1.1), (X1 - 0.12, 5.6, TZT), smusso=0.02)
    # ---- i cavi che pendono tra le travi (non si cuociono)
    ner = mat_sporco('cavo_nero', (0.015, 0.015, 0.015), 0.5, 0.2)
    cavo('cavo_0', cs, ner, [(-9.0, H - 1.1, TRAVI_Z[0]), (-8.2, H - 3.2, -3.0), (-7.4, H - 1.1, TRAVI_Z[1])], 0.05)
    cavo('cavo_1', cs, ner, [(6.0, H - 1.1, TRAVI_Z[1]), (6.8, H - 2.6, 3.2), (7.6, H - 1.1, TRAVI_Z[2])], 0.045)
    cavo('cavo_2', cs, ner, [(-11.0, H - 1.1, TRAVI_Z[2]), (-10.0, H - 3.8, 8.5), (-9.0, H - 0.5, Z1 - 0.2)], 0.04)
    chiodi('chiodi_cucina', cs, ac2, ch, r=0.07)


# ================================================================== le luci (come cucina.js)
def luci():
    c = G['luci']; sc = bpy.context.scene
    w = bpy.data.worlds.new('mondo'); sc.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    bg = w.node_tree.nodes.get('Background')   # la luce fioca dall'alto (HemisphereLight 0xfff0b0)
    bg.inputs['Color'].default_value = (*[x * 0.5 for x in lin(0x8a7a40)], 1); bg.inputs['Strength'].default_value = 0.12
    w.light_settings.distance = 2.5   # l'occlusione: negli angoli e sotto i mobili, a misura di casa gigante

    def punto(nome, pos, hexc, potenza, r=0.2):
        l = bpy.data.lights.new(nome, 'POINT'); l.energy = potenza; l.color = lin(hexc); l.shadow_soft_size = r
        o = bpy.data.objects.new(nome, l); c.objects.link(o); o.location = P(*pos)
    # in three le luci calano piano (decay 1.25-1.4): qui, fisiche, servono piu' forti
    punto('plafoniera', (TXT, H - 1.4, TZT), 0xffdc8a, 6000, 1.2)
    punto('neon', (LXV + 1, H - 7, Z0 + 5.3), 0xd8ffe0, 2200, 0.6)
    punto('lampadina', (X1 - 3, H - 3, Z1 - 3), 0xffa850, 600, 0.3)


def costruisci():
    azzera()
    for k in ('guscio', 'semplici', 'luci'):
        G[k] = collezione(k.upper())
    guscio()
    mobili()
    ferro()
    luci()
    print('OGGETTI', len(bpy.data.objects), flush=True)


def pesi(mn):
    if mn.startswith(('muro_', 'pavimento', 'soffitto')):
        return 1.0
    if mn.startswith(('lacca', 'legno_tavolo', 'frigo')):
        return 0.9
    if mn.startswith('lamiera'):
        return 0.4
    return 0.5


if __name__ == '__main__':
    a = args()
    costruisci()
    if a.salva:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(a.salva))
    if a.anteprima:
        sala.anteprima(a, CAMERE)
    if a.esporta:
        sala.esporta(os.path.abspath(a.esporta), a.lato, a.campioni, 'cucina', pesi, 1024)   # la luce che rimbalza e' morbida: basta 1024
