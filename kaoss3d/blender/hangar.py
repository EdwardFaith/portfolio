"""L'HANGAR: l'atrio del sito 3D (kaoss3d/hangar.js). Uso: blender -b -P hangar.py [-- --foto]
Le misure sono scritte come in three.js (x a destra, y in alto, z verso chi entra): B() le gira per Blender.
Pianta: x da -8.5 a 8.5, z da +4 (la stazione, alle spalle di chi arriva) a -29 (il muro degli schermi).
Muri alti 9 m, poi le capriate ad arco fino a 11 m. (Prima era 20 x 38, alto 12.8: troppo vasto, non sembrava casa.)
Se cambiano le misure: anche X0, X1, ZB, ZS e CAMPATE in hangar.js, CUMULI in cumuli.js, e i muri dei ragni (hangar-muri.js).
Nel .glb: 'hangar_<materiale>' (tutto unito per materiale), le porte 'porta_<id>' con le ante
'anta_<id>_S'/'anta_<id>_D', gli schermi 'schermo_<n>' (piani 1×1, userData: w, h, video)."""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comune import *

random.seed(21)
azzera()
FOTO = '--foto' in sys.argv
R90 = math.pi / 2
M = dict(
    pavimento=materiale('pavimento', (0.2, 0.21, 0.21), 0.2, 0.6, tex='cemento'),
    lamiera=materiale('lamiera', (0.22, 0.23, 0.23), 0.9, 0.45, tex='lamiera'),
    grata=materiale('grata', (0.09, 0.1, 0.1), 0.9, 0.5),
    struttura=materiale('struttura', (0.13, 0.15, 0.145), 0.75, 0.5),
    pannello=materiale('pannello', (0.17, 0.19, 0.185), 0.6, 0.55),
    scuro=materiale('metallo_scuro', (0.06, 0.06, 0.065), 0.9, 0.36),
    acciaio=materiale('acciaio', (0.55, 0.56, 0.58), 1.0, 0.3),
    gomma=materiale('gomma', (0.02, 0.02, 0.022), 0.0, 0.62, tex=None),
    neon=materiale('neon_bianco', (0.9, 0.95, 1.0), 0, 0.3, tex=None, emissione=(0.85, 0.92, 1.0), forza=25),
    rosso=materiale('neon_rosso', (0.9, 0.1, 0.05), 0, 0.3, tex=None, emissione=(1.0, 0.08, 0.04), forza=15),
    piastrelle=materiale('piastrelle', (0.62, 0.58, 0.5), 0.0, 0.35, tex='cemento'),
    vetro=materiale('vetro', (0.5, 0.6, 0.6), 0.0, 0.05, tex=None, trasp=0.25),
    cornice=materiale('cornice_schermo', (0.04, 0.045, 0.05), 0.8, 0.35),
    schermo=materiale('schermo', (0.1, 0.9, 0.2), 0.0, 0.3, tex=None, emissione=(0.1, 1.0, 0.2), forza=4),
)
X0, X1, ZF, ZB, HM, HC = -8.5, 8.5, 4.0, -29.0, 9.0, 11.0


def B(x, y, z):
    return Vector((x, -z, y))


PEZZI = {k: [] for k in M}


def metti(ob, mat):
    PEZZI[mat].append(ob); return ob


def scatola(c, dim, mat, smusso=0.0, rot_y=0.0, nome='s'):
    ob = cubo(nome, (dim[0], dim[2], dim[1]), B(*c), (0, 0, rot_y), M[mat], smusso, 1)
    return metti(ob, mat)


def trave(p0, p1, w, h, mat, smusso=0.0):
    a, b = B(*p0), B(*p1); d = b - a
    ob = cubo('trave', (w, h, d.length), (a + b) / 2, (0, 0, 0), M[mat], smusso, 1)
    ob.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    return metti(ob, mat)


def tubo_t(punti, r, mat, lati=8):
    return metti(tubo('tubo', [tuple(B(*p)) for p in punti], r, M[mat], lati, 2), mat)


def cil_t(c, r, h, mat, asse='y', lati=16, smusso=0.0):
    rot = {'y': (0, 0, 0), 'x': (0, R90, 0), 'z': (R90, 0, 0)}[asse]
    return metti(cilindro('c', r, h, B(*c), rot, M[mat], lati, smusso=smusso), mat)


# ================================================================ IL PAVIMENTO
scatola((0, -0.1, (ZF + ZB) / 2), (X1 - X0, 0.2, ZF - ZB), 'pavimento')
# le fughe delle lastre: un reticolo ogni 4 m, sottile e scuro
for x in range(-8, 9, 4):
    scatola((x, 0.002, (ZF + ZB) / 2), (0.04, 0.006, ZF - ZB), 'scuro')
for z in range(int(ZB) + 2, int(ZF), 4):
    scatola((0, 0.002, z), (X1 - X0, 0.006, 0.04), 'scuro')
# le grate lungo i muri e davanti alle porte
def grata(cx, cz, w, d, ruota=False):
    scatola((cx, 0.005, cz), (w, 0.012, d), 'grata')
    scatola((cx, 0.012, cz), (w + 0.08, 0.008, d + 0.08), 'struttura')
    n = int((w if not ruota else d) / 0.09)
    for k in range(n):
        t = -0.5 + (k + 0.5) / n
        if not ruota: scatola((cx + t * w, 0.02, cz), (0.025, 0.02, d - 0.04), 'scuro')
        else: scatola((cx, 0.02, cz + t * d), (w - 0.04, 0.02, 0.025), 'scuro')
for s in (-1, 1):
    for z0 in (-6.0, -12.8, -19.6, -25.4):
        grata(s * (X1 - 1.7), z0, 1.4, 3.0, True)
for (gx, gz, gw, gd) in [(-4.5, ZB + 3.5, 3.0, 1.2), (4.5, ZB + 3.5, 3.0, 1.2), (-5.2, -9.4, 1.2, 2.4), (5.2, -16.2, 1.2, 2.4)]:
    grata(gx, gz, gw, gd)
# il cerchio al centro, dove sta la scultura: lamiera mandorlata e due anelli d'acciaio
ZS = -12.8
anello_l = cilindro('cerchio', 4.0, 0.03, B(0, 0.012, ZS), (0, 0, 0), M['lamiera'], 96); metti(anello_l, 'lamiera')
for R_, r_ in ((4.05, 0.05), (3.55, 0.03), (2.2, 0.03)):
    t = toro('anello', R_, r_, B(0, 0.025, ZS), (0, 0, 0), M['acciaio'], 128, 6); t.scale = (1, 1, 0.5); metti(t, 'acciaio')
for k in range(12):
    a = k / 12 * 2 * math.pi
    trave((math.cos(a) * 2.25, 0.03, ZS + math.sin(a) * 2.25), (math.cos(a) * 3.5, 0.03, ZS + math.sin(a) * 3.5), 0.06, 0.012, 'acciaio')
# le strisce gialle di sicurezza davanti alla stazione
for k in range(12):
    scatola((-3.3 + k * 0.6, 0.004, 1.2), (0.3, 0.006, 0.12), 'rosso')

# ================================================================ I MURI LUNGHI
COLONNE = [3.6, -2.6, -9.4, -16.2, -23.0, -28.6]
BAIE = [(COLONNE[i], COLONNE[i + 1]) for i in range(len(COLONNE) - 1)]
PORTE = {-6.0: ('chi', 'kaoss'), -12.8: ('visual', 'cosmo'), -19.6: ('illustrazioni', None)}   # al centro delle campate
for s in (-1, 1):
    xm = s * X1   # il filo del muro
    # il fondo del muro: lamiera continua
    scatola((xm + s * 0.15, HM / 2, (ZF + ZB) / 2), (0.3, HM, ZF - ZB), 'pannello')
    # la trave orizzontale, la passerella e la canalina dei cavi
    scatola((xm - s * 0.2, 4.3, (ZF + ZB) / 2), (0.4, 0.35, ZF - ZB), 'struttura', 0.02)
    scatola((xm - s * 0.25, 3.95, (ZF + ZB) / 2), (0.3, 0.06, ZF - ZB), 'scuro')
    for k in range(4): tubo_t([(xm - s * (0.12 + 0.07 * k), 3.85 - 0.06 * (k % 2), z) for z in (ZF, ZB)], 0.03, 'gomma' if k % 2 else 'scuro', 6)
    scatola((xm - s * 0.6, 7.0, (ZF + ZB) / 2), (1.2, 0.12, ZF - ZB), 'grata')
    scatola((xm - s * 1.2, 7.0, (ZF + ZB) / 2), (0.08, 0.25, ZF - ZB), 'struttura')
    for y in (7.55, 8.1): scatola((xm - s * 1.18, y, (ZF + ZB) / 2), (0.05, 0.05, ZF - ZB), 'struttura')
    for z in [ZB + 0.5 + k * 1.5 for k in range(int((ZF - ZB) / 1.5))]:
        scatola((xm - s * 1.18, 7.6, z), (0.06, 1.1, 0.06), 'struttura')
        trave((xm - s * 1.15, 6.94, z), (xm - s * 0.05, 6.2, z), 0.08, 0.08, 'struttura')
    for zc in COLONNE:   # i pilastri
        scatola((xm - s * 0.35, HM / 2, zc), (0.7, HM, 0.8), 'struttura', 0.03)
        scatola((xm - s * 0.45, HM / 2, zc), (0.3, HM - 0.6, 0.5), 'pannello', 0.02)
        scatola((xm - s * 0.42, 0.3, zc), (1.0, 0.6, 1.1), 'struttura', 0.04)
        scatola((xm - s * 0.42, HM - 0.25, zc), (0.95, 0.5, 1.05), 'struttura', 0.03)
        for y in (0.65, 4.0, 6.6):
            for dz in (-0.3, 0.3): cil_t((xm - s * 0.72, y, zc + dz), 0.035, 0.05, 'acciaio', 'x', 8)
    for (za, zb) in BAIE:   # le campate: pannelli in basso, croce di Sant'Andrea in alto
        zc, L = (za + zb) / 2, abs(za - zb) - 0.8
        # in alto: cornice e la croce
        y0, y1 = 4.55, 6.85
        for y in (y0, y1): scatola((xm - s * 0.18, y, zc), (0.25, 0.2, L), 'struttura', 0.01)
        trave((xm - s * 0.2, y0, zc - L / 2), (xm - s * 0.2, y1, zc + L / 2), 0.22, 0.22, 'struttura', 0.01)
        trave((xm - s * 0.2, y0, zc + L / 2), (xm - s * 0.2, y1, zc - L / 2), 0.22, 0.22, 'struttura', 0.01)
        for dz in (-L / 2 + 0.6, L / 2 - 0.6):
            scatola((xm - s * 0.05, (y0 + y1) / 2, zc + dz), (0.06, y1 - y0 - 0.4, 0.9), 'pannello', 0.01)
        # in alto sopra la passerella: le piastre piccole
        for k in range(3):
            scatola((xm - s * 0.04, 8.15, zc - L / 3 + k * L / 3), (0.06, 1.2, L / 3 - 0.15), 'pannello', 0.01)
        # in basso: le lastre con la fuga; la targa vuota dove non c'è la porta
        porta = PORTE.get(round(zc, 2))
        ha_porta = porta and porta[0 if s < 0 else 1]
        for k in range(4):
            zz = zc - L / 2 + (k + 0.5) * L / 4
            if ha_porta and abs(zz - zc) < 1.9: continue
            scatola((xm - s * 0.04, 2.0, zz), (0.07, 3.6, L / 4 - 0.06), 'pannello', 0.01)
            scatola((xm - s * 0.08, 0.9, zz), (0.04, 0.5, L / 4 - 0.5), 'scuro', 0.005)
        if not ha_porta:
            scatola((xm - s * 0.1, 2.5, zc), (0.08, 1.3, min(4.2, L - 1)), 'struttura', 0.02)
            scatola((xm - s * 0.12, 2.5, zc), (0.06, 1.1, min(4.0, L - 1.2)), 'scuro', 0.01)

# ================================================================ LE PORTE
PORTE_N = []


def porta(id_, c, rot_y, larga=2.4, alta=3.3):
    """porta stagna: telaio smussato a esagono, la luce sopra, due ante con le croci in rilievo"""
    g = bpy.data.objects.new('porta_' + id_, None); collega(g); g.location = B(*c); g.rotation_euler = (0, 0, rot_y)
    g['porta'] = id_
    loc = []
    W, H, F = larga, alta, 0.45   # F: la fascia del telaio
    # il telaio: montanti, architrave, gli smussi in alto, la soglia
    for sx in (-1, 1):
        loc.append(cubo('t', (F, 0.5, H + 0.2), (sx * (W / 2 + F / 2), 0.0, (H + 0.2) / 2), mat=M['struttura'], smusso=0.03))
        sm = cubo('t', (F * 1.3, 0.48, F * 1.3), (sx * (W / 2 - 0.05), 0.0, H - 0.08), (0, sx * math.radians(45), 0), M['struttura'], 0.03); loc.append(sm)
        loc.append(cubo('t', (0.12, 0.56, H - 0.6), (sx * (W / 2 + F - 0.1), -0.02, (H - 0.6) / 2 + 0.15), mat=M['scuro'], smusso=0.01))
        for z in (0.5, 1.6, 2.6): loc.append(cubo('b', (0.06, 0.08, 0.06), (sx * (W / 2 + 0.22), -0.27, z), mat=M['acciaio']))
    loc.append(cubo('t', (W + 2 * F, 0.5, F), (0, 0.0, H + 0.2 + F / 2), mat=M['struttura'], smusso=0.03))
    loc.append(cubo('t', (W + 0.1, 0.4, 0.1), (0, 0.0, 0.05), mat=M['scuro'], smusso=0.01))
    luce = cubo('luce', (W * 0.5, 0.06, 0.08), (0, -0.27, H + 0.45), mat=M['neon'], smusso=0.01)
    loc.append(cubo('t', (W * 0.56, 0.08, 0.16), (0, -0.24, H + 0.45), mat=M['scuro'], smusso=0.01))
    # il telaio va nel mondo (così si unisce per materiale con il resto dell'hangar)
    bpy.context.view_layer.update()
    for o in loc + [luce]:
        o.parent = g
    bpy.context.view_layer.update()
    for o in loc + [luce]:
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
    for o in loc: PEZZI['struttura' if o.data.materials[0] == M['struttura'] else ('scuro' if o.data.materials[0] == M['scuro'] else 'acciaio')].append(o)
    PEZZI['neon'].append(luce)
    # le ante: nodi separati (hangar.js le fa scorrere)
    ante = []
    for sx, nome in ((-1, 'S'), (1, 'D')):
        a = []
        aw = W / 2
        a.append(cubo('a', (aw - 0.02, 0.12, H - 0.05), (0, 0, (H - 0.05) / 2), mat=M['pannello'], smusso=0.02))
        for zz0, zz1 in ((0.15, H / 2 - 0.05), (H / 2 + 0.05, H - 0.25)):
            # la croce in rilievo dentro ogni riquadro, e la cornice
            hh = zz1 - zz0
            for d in (1, -1):
                ang = math.atan2(hh, aw - 0.3) * d
                cr = cubo('x', (math.hypot(aw - 0.3, hh) - 0.05, 0.06, 0.1), (0, -0.07, (zz0 + zz1) / 2), (0, ang, 0), M['struttura'], 0.01)
                a.append(cr)
            for zz in (zz0, zz1): a.append(cubo('r', (aw - 0.18, 0.07, 0.08), (0, -0.07, zz), mat=M['struttura'], smusso=0.01))
            for xx in (-(aw - 0.25) / 2, (aw - 0.25) / 2): a.append(cubo('r', (0.08, 0.07, hh), (xx, -0.07, (zz0 + zz1) / 2), mat=M['struttura'], smusso=0.01))
        a.append(cubo('m', (0.06, 0.1, 0.5), (-sx * (aw / 2 - 0.12), -0.12, 1.2), mat=M['acciaio'], smusso=0.01))
        for o in a: o.location.x += sx * aw / 2; fissa(o)
        an = unisci(f'anta_{id_}_{nome}', a)
        an.parent = g; an.location = (0, 0, 0)
        ante.append(an)
    PORTE_N.append((g, ante))
    return g


for zc, (sin, des) in PORTE.items():
    if sin: porta(sin, (X0 + 0.25, 0, zc), R90)    # il davanti della porta (-y di Blender) guarda dentro l'hangar
    if des: porta(des, (X1 - 0.25, 0, zc), -R90)

# ================================================================ IL MURO DI FONDO: gli schermi e la porta V
scatola((0, HC / 2, ZB - 0.15), (X1 - X0, HC, 0.3), 'pannello')
for x in (-7.95, 7.95):
    scatola((x, HM / 2, ZB + 0.4), (0.8, HM, 0.6), 'struttura', 0.03)
scatola((0, 8.9, ZB + 0.35), (X1 - X0, 0.5, 0.5), 'struttura', 0.03)
scatola((0, 9.6, ZB + 0.3), (X1 - X0, 0.12, 0.4), 'scuro')
# il telaio degli schermi: una griglia di travi
scatola((0, 7.6, ZB + 0.25), (15.2, 0.22, 0.3), 'struttura', 0.01)
for y in (0.9, 4.0):   # interrotte dove c'è la porta V
    for sx in (-1, 1): scatola((sx * 5.0, y, ZB + 0.25), (5.2, 0.22, 0.3), 'struttura', 0.01)
porta('codice', (0, 0, ZB + 0.25), 0.0, 2.6, 3.0)
SCHERMI = [   # x, y, w, h (centro e misure, in metri), video: passa il giro dei video
    (0, 6.0, 5.4, 3.0, 1), (-5.2, 5.6, 3.2, 1.9, 1), (5.2, 5.6, 3.2, 1.9, 1), (-4.6, 2.45, 2.8, 1.6, 0), (4.6, 2.45, 2.8, 1.6, 0),
    (-2.6, 8.25, 1.5, 0.85, 0), (2.6, 8.25, 1.5, 0.85, 0), (-6.6, 8.1, 1.3, 0.75, 0), (6.6, 8.1, 1.3, 0.75, 0),
    (-7.0, 3.6, 1.0, 0.6, 0), (7.0, 3.6, 1.0, 0.6, 0), (-2.55, 3.2, 1.1, 0.65, 0), (2.55, 3.2, 1.1, 0.65, 0),
    (-4.2, 0.9, 1.0, 0.55, 0), (4.2, 0.9, 1.0, 0.55, 0), (-6.9, 1.8, 0.9, 0.5, 0), (6.9, 1.8, 0.9, 0.5, 0),
]
nodi_schermo = []
for i, (x, y, w, h, vid) in enumerate(SCHERMI):
    z = ZB + 0.55
    scatola((x, y, z - 0.12), (w + 0.36, h + 0.36, 0.3), 'cornice', 0.04)
    scatola((x, y, z - 0.02), (w + 0.12, h + 0.12, 0.12), 'scuro', 0.01)
    for sx in (-1, 1):
        for sy in (-1, 1): cil_t((x + sx * (w / 2 + 0.1), y + sy * (h / 2 + 0.1), z + 0.04), 0.025, 0.04, 'acciaio', 'z', 8)
    # il piano dello schermo: 1×1, scalato dalla parte di three.js (userData w, h)
    sc = cubo(f'schermo_{i}', (1, 0.01, 1), B(x, y, z + 0.06), mat=M['schermo'])
    sc['w'] = w; sc['h'] = h; sc['video'] = vid
    nodi_schermo.append(sc)
# i cavi che pendono dietro gli schermi, e le scatole di giunzione
for k in range(8):
    x = -7 + k * 2; tubo_t([(x, 9.2, ZB + 0.4), (x + 0.3, 8.6 - (k % 3) * 0.4, ZB + 0.45), (x + 0.5, 7.8, ZB + 0.4)], 0.03, 'gomma', 6)

# ================================================================ LA TESTATA DELLA STAZIONE (alle spalle di chi arriva)
PX, PH = 3.6, 5.0
for x0, x1 in ((X0, -PX), (PX, X1)):
    scatola(((x0 + x1) / 2, HC / 2, ZF + 0.15), (x1 - x0, HC, 0.3), 'pannello')
scatola((0, (PH + HC) / 2, ZF + 0.15), (2 * PX, HC - PH, 0.3), 'pannello')
for sx in (-1, 1):   # la cornice del portale
    scatola((sx * (PX + 0.35), PH / 2 + 0.3, ZF - 0.25), (0.7, PH + 0.6, 0.6), 'struttura', 0.04)
    scatola((sx * (PX + 0.75), 3.2, ZF - 0.15), (0.3, 6.4, 0.4), 'scuro', 0.02)
    trave((sx * (PX - 0.6), PH - 0.05, ZF - 0.25), (sx * PX, PH - 0.65, ZF - 0.25), 0.9, 0.6, 'struttura', 0.03)
scatola((0, PH + 0.35, ZF - 0.25), (2 * PX + 1.4, 0.7, 0.6), 'struttura', 0.04)
# il grande telaio reticolare sopra il portale, con la targa (three.js ci scrive METRO · LIMINAL)
scatola((0, 7.0, ZF - 0.3), (9.0, 2.0, 0.2), 'scuro', 0.02)
targa = cubo('targa_metro', (8.2, 0.05, 1.6), B(0, 7.0, ZF - 0.42), mat=M['pannello']); metti(targa, 'pannello')
for y in (5.85, 8.15): scatola((0, y, ZF - 0.35), (10.0, 0.25, 0.35), 'struttura', 0.01)
for k in range(9):
    x = -5 + k * 1.25
    trave((x, 5.85, ZF - 0.5), (x + 1.25 * (1 if k % 2 else -1) * 0.0 + 0.6, 8.15, ZF - 0.5), 0.12, 0.12, 'struttura')
for x in (-5.0, 5.0): scatola((x, 7.0, ZF - 0.4), (0.35, 2.6, 0.35), 'struttura', 0.02)
for x in range(-9, 10, 3):
    if abs(x) < 5.5 or abs(x) > X1 - 1: continue
    scatola((x, 2.0, ZF - 0.05), (2.6, 3.6, 0.08), 'pannello', 0.01)

# i tornelli davanti al portale
ZT = 2.3
for k in range(7):
    x = -PX + k * (2 * PX / 6)
    scatola((x, 0.55, ZT), (0.28, 1.1, 1.3), 'acciaio', 0.04)
    scatola((x, 1.12, ZT), (0.3, 0.05, 1.32), 'scuro', 0.01)
    scatola((x, 1.0, ZT - 0.45), (0.3, 0.12, 0.25), 'scuro', 0.02)
    scatola((x, 1.08, ZT - 0.45), (0.12, 0.02, 0.1), 'neon', 0.0)
    if k < 6:   # i battenti di vetro
        for sx in (-1, 1):
            scatola((x + sx * 0.0 + (2 * PX / 6) / 2 + sx * 0.3, 0.75, ZT), (0.45, 0.7, 0.03), 'vetro', 0.0)
for sx in (-1, 1):   # le transenne fino ai lati
    for k in range(5):
        x = sx * (PX + 0.4 + k * 0.6)
        cil_t((x, 0.55, ZT), 0.03, 1.1, 'acciaio', 'y', 10)
    for y in (0.5, 1.05): trave((sx * (PX + 0.4), y, ZT), (sx * (PX + 2.8), y, ZT), 0.04, 0.04, 'acciaio')

# ================================================================ IL TUNNEL DELLE SCALE: scende verso la metro
Z_PIANO = ZF + 3.5   # dove finisce il pianerottolo
PEND = math.radians(30)
LS = 15.0            # la lunghezza della discesa (in pianta)
Z_FINE = Z_PIANO + LS
Y_FINE = -LS * math.tan(PEND)
def suolo(z):
    return 0.0 if z <= Z_PIANO else -(z - Z_PIANO) * math.tan(PEND)
# le pareti a piastrelle e il soffitto: seguono la discesa
for sx in (-1, 1):
    pts_basso = []
    for k in range(21):
        z = ZF + (Z_FINE + 2 - ZF) * k / 20
        pts_basso.append(z)
    for k in range(20):
        za, zb = pts_basso[k], pts_basso[k + 1]
        ya, yb = suolo(za), suolo(zb)
        # un trapezio di parete fra za e zb, alto PH
        bm = bmesh.new()
        q = [B(sx * PX, ya - 0.3, za), B(sx * PX, yb - 0.3, zb), B(sx * PX, yb + PH, zb), B(sx * PX, ya + PH, za)]
        v = [bm.verts.new(p) for p in q]; bm.faces.new(v if sx > 0 else v[::-1])
        metti(da_bmesh('parete', bm, M['piastrelle']), 'piastrelle')
        bm = bmesh.new()
        q = [B(-PX, ya + PH, za), B(PX, ya + PH, za), B(PX, yb + PH, zb), B(-PX, yb + PH, zb)]
        v = [bm.verts.new(p) for p in q]; bm.faces.new(v)
        metti(da_bmesh('soffitto', bm, M['pannello']), 'pannello')
        if sx > 0:   # le strisce di luce sul soffitto, e le costole
            zm = (za + zb) / 2
            for x in (-1.6, 1.6): trave((x, suolo(za) + PH - 0.05, za + 0.1), (x, suolo(zb) + PH - 0.05, zb - 0.1), 0.18, 0.06, 'neon')
            trave((-PX, suolo(za) + PH - 0.1, za), (PX, suolo(za) + PH - 0.1, za), 0.15, 0.2, 'struttura')
            for xx in (-PX + 0.08, PX - 0.08): trave((xx, suolo(za) - 0.2, za), (xx, suolo(za) + PH, za), 0.16, 0.18, 'struttura')
# il pianerottolo
scatola((0, -0.1, (ZF + Z_PIANO) / 2), (2 * PX, 0.2, Z_PIANO - ZF), 'lamiera')
# la scala fissa al centro
NGR = int(LS / 0.3)
for k in range(NGR):
    z = Z_PIANO + (k + 0.5) * LS / NGR; y = suolo(Z_PIANO + k * LS / NGR)
    scatola((0, y - 0.09, z), (2.6, 0.18 + 0.02, LS / NGR + 0.01), 'pavimento')
    scatola((0, y - 0.005, z - LS / NGR / 2 + 0.03), (2.6, 0.02, 0.05), 'acciaio')
# le due scale mobili ai lati, con le balaustre di vetro e il corrimano
for sx in (-1, 1):
    xc = sx * 2.35
    for k in range(NGR + 8):
        z = Z_PIANO - 1.2 + (k + 0.5) * (LS + 2.4) / (NGR + 8)
        y = suolo(z) if z > Z_PIANO else 0.0
        scatola((xc, y - 0.04, z), (1.0, 0.08, (LS + 2.4) / (NGR + 8) - 0.02), 'scuro')
        for r in range(5): scatola((xc - 0.4 + r * 0.2, y + 0.005, z), (0.05, 0.015, (LS + 2.4) / (NGR + 8) - 0.04), 'acciaio')
    for bx in (xc - 0.6, xc + 0.6):
        for k in range(16):
            za = Z_PIANO - 1.5 + k * (LS + 3) / 16; zb = za + (LS + 3) / 16
            ya, yb = (suolo(za) if za > Z_PIANO else 0.0), (suolo(zb) if zb > Z_PIANO else 0.0)
            bm = bmesh.new(); q = [B(bx, ya + 0.1, za), B(bx, yb + 0.1, zb), B(bx, yb + 1.0, zb), B(bx, ya + 1.0, za)]
            v = [bm.verts.new(p) for p in q]; bm.faces.new(v); metti(da_bmesh('vetro', bm, M['vetro']), 'vetro')
            trave((bx, ya + 0.05, za), (bx, yb + 0.05, zb), 0.12, 0.25, 'acciaio')
        pts = [(bx, 1.02, Z_PIANO - 1.8)] + [(bx, (suolo(z) if z > Z_PIANO else 0.0) + 1.02, z) for z in (Z_PIANO - 0.6, Z_PIANO + 0.6, Z_PIANO + LS * 0.5, Z_FINE + 1)]
        tubo_t(pts, 0.045, 'gomma', 8)
        cil_t((bx, 0.55, Z_PIANO - 1.75), 0.09, 1.1, 'acciaio', 'y', 16, 0.02)

# ================================================================ IL TETTO: capriate ad arco, la spina, le luci
XA = X1 - 0.4; RA = (XA ** 2 + (HC - HM) ** 2) / (2 * (HC - HM)); YC = HC - RA   # il cerchio che passa per (±XA, HM) e (0, HC)
def arco(r, n=24):
    a0 = math.asin(XA / RA)
    return [(r * math.sin(-a0 + 2 * a0 * k / n), YC + r * math.cos(-a0 + 2 * a0 * k / n)) for k in range(n + 1)]
for zc in COLONNE:
    sup, inf = arco(RA), arco(RA - 0.9)
    for k in range(len(sup) - 1):
        trave((sup[k][0], sup[k][1], zc), (sup[k + 1][0], sup[k + 1][1], zc), 0.3, 0.3, 'struttura')
        trave((inf[k][0], inf[k][1], zc), (inf[k + 1][0], inf[k + 1][1], zc), 0.25, 0.25, 'struttura')
        a, b = (sup[k], inf[k + 1]) if k % 2 else (inf[k], sup[k + 1])
        trave((a[0], a[1], zc), (b[0], b[1], zc), 0.12, 0.12, 'struttura')
    for sx in (-1, 1):   # il mensolone che porta la capriata sul pilastro
        trave((sx * (X1 - 0.7), 7.4, zc), (sx * (X1 - 1.9), inf[0 if sx < 0 else -1][1] + 0.6, zc), 0.3, 0.3, 'struttura')
# il manto del tetto, sopra le capriate, e gli arcarecci
n = 36; a0 = math.asin(X1 / (RA + 0.35))
for k in range(n):
    ta, tb = -a0 + 2 * a0 * k / n, -a0 + 2 * a0 * (k + 1) / n
    pa = ((RA + 0.35) * math.sin(ta), YC + (RA + 0.35) * math.cos(ta)); pb = ((RA + 0.35) * math.sin(tb), YC + (RA + 0.35) * math.cos(tb))
    bm = bmesh.new(); q = [B(pa[0], pa[1], ZF), B(pb[0], pb[1], ZF), B(pb[0], pb[1], ZB), B(pa[0], pa[1], ZB)]
    v = [bm.verts.new(p) for p in q]; bm.faces.new(v); metti(da_bmesh('tetto', bm, M['pannello']), 'pannello')
    if k % 3 == 0: trave((pa[0], pa[1] - 0.15, ZF), (pa[0], pa[1] - 0.15, ZB), 0.2, 0.25, 'struttura')
# la spina centrale: una trave reticolare lungo tutto l'hangar, con la passerella
for x in (-0.6, 0.6):
    for y in (HC - 1.7, HC - 0.7): trave((x, y, ZF), (x, y, ZB), 0.16, 0.16, 'struttura')
for k in range(int(ZF - ZB) * 1):
    z = ZF - k
    for x in (-0.6, 0.6): trave((x, HC - 1.7, z), (x, HC - 0.7, z - 0.5), 0.07, 0.07, 'struttura')
scatola((0, HC - 1.75, (ZF + ZB) / 2), (1.1, 0.06, ZF - ZB), 'grata')
# le file di luci: due linee lungo il tetto e le plafoniere sotto la spina
for x in (-4.5, 4.5):
    y = YC + math.sqrt(RA ** 2 - x ** 2) - 1.2
    for zc in [(a + b) / 2 for a, b in BAIE]:
        scatola((x, y, zc), (0.3, 0.12, 3.6), 'scuro', 0.02)
        scatola((x, y - 0.07, zc), (0.2, 0.03, 3.5), 'neon')
        for dz in (-1.6, 1.6): trave((x, y, zc + dz), (x, y + 1.0, zc + dz), 0.02, 0.02, 'scuro')
for zc in [(a + b) / 2 for a, b in BAIE]:
    for x in (-0.35, 0.35):
        scatola((x, HC - 1.85, zc), (0.22, 0.1, 3.0), 'scuro', 0.02)
        scatola((x, HC - 1.91, zc), (0.14, 0.03, 2.9), 'neon')

# ================================================================ unisco per materiale e cuocio
pezzi_finali = []
for k, lista in PEZZI.items():
    lista = [o for o in lista if o.name in bpy.data.objects and o.parent is None]
    if not lista: continue
    for o in lista: fissa(o)
    ob = unisci('hangar_' + M[k].name, lista)
    pezzi_finali.append(ob)
porte_obj = []
for g, ante in PORTE_N:
    figli = [o for o in g.children if o not in ante]
    porte_obj += ante
for o in pezzi_finali + porte_obj + nodi_schermo:
    uv_scatola(o, 2.0 if 'pavimento' in o.name or 'pannello' in o.name or 'piastrelle' in o.name else 1.0)
print('triangoli', conta_triangoli(pezzi_finali + porte_obj))
cuocere = [o for o in pezzi_finali if not any(x in o.name for x in ('neon', 'vetro', 'rosso', 'schermo'))] + porte_obj
uv_atlante(cuocere, 0.0015)
cuoci_ao(cuocere, 'hangar_ao', 4096, 24, 1.4)
radice = bpy.data.objects.new('hangar', None); collega(radice)
for o in pezzi_finali + nodi_schermo: o.parent = radice
for g, ante in PORTE_N: g.parent = radice
esporta(OUT / 'hangar.glb', [radice] + pezzi_finali + nodi_schermo + [g for g, _ in PORTE_N] + porte_obj)
if FOTO:
    c = bpy.data.cameras.new('cam'); c.lens = 18; cam = bpy.data.objects.new('cam', c); collega(cam)
    cam.location = B(0, 1.7, 1.0); cam.rotation_euler = (R90 - 0.05, 0, 0)
    sc = bpy.context.scene; sc.camera = cam
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = 1600, 900
    w = sc.world; w.use_nodes = True; w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.02
    for x in (-5, 5):
        for z in (-6, -16, -26):
            ld = bpy.data.lights.new('l', 'AREA'); ld.energy = 2500; ld.size = 3; lo = bpy.data.objects.new('l', ld); collega(lo); lo.location = B(x, 10, z)
    fotografa(os.path.join(os.environ.get('FOTO_DIR', '/tmp'), 'hangar.png'))
