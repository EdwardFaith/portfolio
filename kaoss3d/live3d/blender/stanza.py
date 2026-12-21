"""LA STANZA DEL LIVE (Radio KaOsS live) — costruita da zero in Blender, sul riferimento:
uno studio radio abbandonato, l'intonaco blu che si scrosta, il pavimento bagnato, il telo verde
sui sostegni (qui ci si proietta la radio), il banco col mixer, i microfoni a braccio, il monitor,
i giradischi, la telecamera sul treppiede, le casse alte, i fogli per terra, i cavi, la finestra.
Della stanza di prima restano: le pile di casse coi conigli sopra, le cassette di legno, la lampadina
che pende, i tubi sul soffitto, la porta per tornare nella sala (la porta e' un modello a parte: porta.py).

Si lancia senza aprire Blender:
  blender --background --factory-startup --python stanza.py -- [opzioni]
    --anteprima FILE.png   rende le inquadrature (Cycles), --camera ref,ingresso,...
    --esporta CARTELLA     cuoce la luce (due atlanti) ed esporta live.glb + guscio.webp + cose.webp
    --lato N               lato degli atlanti (4096)
    --campioni N           campioni (anteprima e cottura)
    --salva FILE.blend
"""
import bpy, bmesh, sys, os, math, argparse
QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
sys.modules.pop('attrezzi', None)
from attrezzi import *
from attrezzi import _bm_ob
from mathutils import Vector, Euler

X0, X1, Z0, Z1, H = -7.0, 7.0, -5.0, 5.0, 4.3
TELO = dict(x=-0.65, z=-4.45, w=4.7, h=3.15, y0=0.45)   # il telo verde: centro x, z, larghezza, altezza, bordo basso

CAMERE = {   # in three: posizione, dove guarda, obiettivo mm
    'ref': ((0.6, 1.55, 4.4), (0.6, 1.45, -5.0), 21),
    'ingresso': ((4.5, 1.6, 3.6), (-0.65, 1.7, -4.4), 24),
    'scrivania': ((1.4, 1.45, -0.5), (1.2, 0.95, -2.5), 30),
    'sinistra': ((-5.5, 1.6, 3.5), (0.0, 1.2, -3.0), 24),
}

G = {}   # le collezioni


def args():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument('--anteprima'); p.add_argument('--camera', default='ref')
    p.add_argument('--esporta'); p.add_argument('--lato', type=int, default=4096)
    p.add_argument('--campioni', type=int, default=128); p.add_argument('--larghezza', type=int, default=1400)
    p.add_argument('--salva'); p.add_argument('--guadagno', type=float, default=1.0)
    return p.parse_args(argv)


# ================================================================== il guscio
def guscio():
    c = G['guscio']
    mi, pa, so = mat_intonaco(), mat_pavimento(), mat_soffitto()
    W, D = X1 - X0, Z1 - Z0
    piano('pavimento', c, pa, W, D, (0, 0, 0), (0, 0, 0), 8, 6)
    piano('soffitto', c, so, W, D, (0, H, 0), (math.pi, 0, 0), 8, 6)
    piano('muro_fondo', c, mi, W, H, (0, H / 2, Z0), (math.pi / 2, 0, 0), 8, 3)
    piano('muro_davanti', c, mi, W, H, (0, H / 2, Z1), (math.pi / 2, 0, math.pi), 8, 3)
    piano('muro_destra', c, mi, D, H, (X1, H / 2, 0), (math.pi / 2, 0, -math.pi / 2), 6, 3)
    # il muro di sinistra ha la finestra: z da -3.7 a -1.3, y da 1.0 a 3.1
    fz0, fz1, fy0, fy1 = -3.7, -1.3, 1.0, 3.1
    rs = (math.pi / 2, 0, math.pi / 2)
    piano('muro_sx_a', c, mi, fz0 - Z0, H, (X0, H / 2, (Z0 + fz0) / 2), rs, 1, 3)
    piano('muro_sx_b', c, mi, Z1 - fz1, H, (X0, H / 2, (fz1 + Z1) / 2), rs, 4, 3)
    piano('muro_sx_sotto', c, mi, fz1 - fz0, fy0, (X0, fy0 / 2, (fz0 + fz1) / 2), rs)
    piano('muro_sx_sopra', c, mi, fz1 - fz0, H - fy1, (X0, (fy1 + H) / 2, (fz0 + fz1) / 2), rs)
    # lo spessore del muro intorno alla finestra
    T = 0.32
    scatola('davanzale', c, mi, (T, 0.04, fz1 - fz0), (X0 - T / 2, fy0 - 0.02, (fz0 + fz1) / 2))
    scatola('architrave', c, mi, (T, 0.04, fz1 - fz0), (X0 - T / 2, fy1 + 0.02, (fz0 + fz1) / 2))
    scatola('spalla_a', c, mi, (T, fy1 - fy0, 0.04), (X0 - T / 2, (fy0 + fy1) / 2, fz0 - 0.02))
    scatola('spalla_b', c, mi, (T, fy1 - fy0, 0.04), (X0 - T / 2, (fy0 + fy1) / 2, fz1 + 0.02))
    # il telaio di ferro, i vetri (pochi: gli altri sono rotti)
    fe = mat_sporco('ferro_finestra', (0.03, 0.035, 0.04), 0.5, 0.3)
    xf = X0 - 0.2
    for i, z in enumerate((fz0, -2.9, -2.1, fz1)):
        scatola(f'montante_{i}', c, fe, (0.05, fy1 - fy0, 0.05), (xf, (fy0 + fy1) / 2, z))
    for i, y in enumerate((fy0, 1.7, 2.4, fy1)):
        scatola(f'traverso_{i}', c, fe, (0.05, 0.05, fz1 - fz0), (xf, y, (fz0 + fz1) / 2))
    vetro = materiale('vetro', (0.05, 0.07, 0.1), 0.2, (0.12, 0.2, 0.42), 0.6)
    for (zi, yi) in ((0, 0), (2, 0), (1, 2), (2, 1)):
        za = (fz0, -2.9, -2.1, fz1)[zi]; zb = (fz0, -2.9, -2.1, fz1)[zi + 1]
        ya = (fy0, 1.7, 2.4, fy1)[yi]; yb = (fy0, 1.7, 2.4, fy1)[yi + 1]
        piano(f'vetro_{zi}{yi}', c, vetro, zb - za, yb - ya, (xf + 0.01, (ya + yb) / 2, (za + zb) / 2), rs)
    # fuori: la notte, qualche finestra lontana accesa
    m = bpy.data.materials.new('notte'); A = Albero(m); p = A.pos()
    cielo = A.mescola((0.03, 0.06, 0.16), (0.09, 0.15, 0.32), A.rampa(A.rumore(p, 0.6, 3), [(0.3, (0, 0, 0)), (0.7, (1, 1, 1))]))
    luci = A.rampa(A.rumore(p, 3.0, 1, 0.5, 0.0, stira=(3, 3, 1.4)), [(0.7, (0, 0, 0)), (0.72, (0.9, 0.7, 0.4))])
    sep = A.nodo('ShaderNodeSeparateXYZ'); A.unisci(p, sep.inputs['Vector'])
    basso = A.rampa(sep.outputs['Z'], [(1.6, (1, 1, 1)), (1.7, (0, 0, 0))])
    luci = A.mescola(luci, basso, 1.0, 'MULTIPLY')
    em = A.mescola(cielo, luci, 1.0, 'ADD')
    A.bsdf.inputs['Base Color'].default_value = (0, 0, 0, 1)
    A.unisci(em, A.bsdf.inputs['Emission Color']); A.bsdf.inputs['Emission Strength'].default_value = 1.6
    piano('fuori', c, m, 3.6, 2.8, (X0 - 0.9, 2.05, -2.5), rs)
    # (le travi del soffitto ora sono di ferro: ferro())


# ================================================================== il ferro (l'estetica dell'hangar)
# Come l'atrio del sito: pilastri d'acciaio a H, travi chiodate, croci di Sant'Andrea, lamiera
# ondulata, strisce di luce fredda, il neon rosso. Il blu che si scrosta resta sopra la lamiera.
PIL_X = (-5.4, 5.2)            # i pilastri sul muro di fondo
PIL_XF = (-3.6, 2.8)           # sul muro davanti (la porta e' a x 4.6)
PIL_Z = (-0.4, 2.4)            # sui due muri di lato (e le travi trasversali del soffitto)


def mat_acciaio(nome='acciaio', c1=(0.045, 0.05, 0.05), ruggine=0.35):
    """Acciaio scuro verniciato: graffi chiari sugli spigoli, la ruggine che cola dal basso."""
    m = bpy.data.materials.get(nome)
    if m:
        return m
    m = bpy.data.materials.new(nome); A = Albero(m); p = A.pos()
    v = A.rampa(A.rumore(p, 9, 8), [(0.3, (0.7, 0.7, 0.7)), (0.75, (1.25, 1.25, 1.25))])
    c = A.mescola(c1, v, 1.0, 'MULTIPLY')
    sep = A.nodo('ShaderNodeSeparateXYZ'); A.unisci(p, sep.inputs['Vector'])
    basso = A.rampa(sep.outputs['Z'], [(0.0, (1, 1, 1)), (1.0, (0, 0, 0))])
    rug = A.rampa(A.rumore(p, 4, 10, 0.6, 0.0, stira=(1, 1, 0.25)), [(0.45, (0, 0, 0)), (0.7, (ruggine, ruggine, ruggine))])
    rug = A.mescola(rug, basso, 1.0, 'MULTIPLY')
    A.colore(A.mescola(c, (0.16, 0.06, 0.025), rug))
    A.bsdf.inputs['Roughness'].default_value = 0.5
    return m


def trave_h(nome, coll, mat, a, b, alt=0.3, lar=0.2, sp=0.025, ruota=0.0):
    """Una trave a H (o I) da a a b: due ali e l'anima. ruota: gira il profilo attorno al suo asse."""
    a, b = Vector(a), Vector(b)
    L = (b - a).length
    bm = bmesh.new()
    for (w, h, oy) in ((lar, sp, alt / 2 - sp / 2), (lar, sp, -alt / 2 + sp / 2), (sp, alt - 2 * sp, 0)):
        g = bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.scale(bm, vec=(w, h, L), verts=g['verts'])
        bmesh.ops.translate(bm, vec=(0, oy, L / 2), verts=g['verts'])
    ob = _bm_ob(nome, bm, mat, coll, (0, 0, 0), (0, 0, 0))
    # il profilo sta su z (lunghezza), x (larghezza), y (altezza): lo si porta da a verso b
    d = (P(*b) - P(*a)).normalized()
    q = d.to_track_quat('Z', 'Y')
    ob.rotation_mode = 'QUATERNION'
    ob.rotation_quaternion = q @ Euler((0, 0, ruota)).to_quaternion()
    ob.location = P(*a)
    return ob


def chiodi(nome, coll, mat, punti, r=0.018):
    """Teste di chiodo (rivetti): mezze sfere schiacciate, tutte in un oggetto."""
    bm = bmesh.new()
    for i, (pos, normale) in enumerate(punti):
        g = bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=4, radius=r)
        vs = g['verts']
        bmesh.ops.scale(bm, vec=(1, 1, 0.45), verts=vs)
        n = P(*normale).normalized()
        rot = n.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        bmesh.ops.transform(bm, matrix=rot, verts=vs)
        bmesh.ops.translate(bm, vec=P(*pos), verts=vs)
    return _bm_ob(nome, bm, mat, coll, (0, 0, 0), (0, 0, 0), liscio=True)


def lamiera(nome, coll, mat, L, h, pos, yaw, passo=0.076, amp=0.018, salta=None):
    """Lamiera ondulata lunga L (lungo x locale), alta h, appoggiata a terra; onde verticali.
    salta: (da, a) in x locale dove non c'e' (la porta)."""
    bm = bmesh.new()
    n = max(2, int(L / passo * 4))
    righe = []
    for j in (0, 1):
        riga = []
        for i in range(n + 1):
            x = -L / 2 + L * i / n
            z = amp * math.sin(x / passo * 2 * math.pi)
            riga.append(bm.verts.new((x, z, j * h)))
        righe.append(riga)
    for i in range(n):
        x = -L / 2 + L * (i + 0.5) / n
        if salta and salta[0] < x < salta[1]:
            continue
        bm.faces.new((righe[0][i], righe[0][i + 1], righe[1][i + 1], righe[1][i]))
    # il bordo di sopra, ripiegato
    ob = _bm_ob(nome, bm, mat, coll, P(*pos), (0, 0, yaw), liscio=True)
    return ob


def ferro():
    c = G['cose']; gs = G['guscio']
    ac = mat_acciaio()
    ac2 = mat_acciaio('acciaio_chiaro', (0.075, 0.08, 0.08), 0.45)
    la = mat_acciaio('lamiera', (0.06, 0.07, 0.075), 0.6)
    W, D = X1 - X0, Z1 - Z0
    ch = []   # i chiodi
    # ---- i pilastri: a H, contro i muri, con la piastra a terra e la mensola in alto
    pil = []
    for x in PIL_X:
        pil.append(((x, 0, Z0 + 0.13), (0, 0, 1), 0.0))
    for x in PIL_XF:
        pil.append(((x, 0, Z1 - 0.13), (0, 0, -1), 0.0))
    for z in PIL_Z:
        pil.append(((X0 + 0.13, 0, z), (1, 0, 0), math.pi / 2))
        pil.append(((X1 - 0.13, 0, z), (-1, 0, 0), math.pi / 2))
    for i, ((x, _, z), n, r) in enumerate(pil):
        trave_h(f'pilastro_{i}', c, ac, (x, 0, z), (x, H, z), alt=0.26, lar=0.24, ruota=r)
        scatola(f'pilastro_piastra_{i}', c, ac2, (0.42, 0.03, 0.42), (x, 0.015, z), smusso=0.004)
        for sx in (-1, 1):
            for sz in (-1, 1):
                ch.append(((x + sx * 0.16, 0.03, z + sz * 0.16), (0, 1, 0)))
        # i chiodi lungo l'ala davanti, a coppie, ogni 40 cm
        ox, oz = n[0] * 0.135, n[2] * 0.135
        tx, tz = (n[2], n[0])   # di lato
        for k in range(1, 11):
            y = k * 0.4
            for s in (-1, 1):
                ch.append(((x + ox + tx * s * 0.07, y, z + oz + tz * s * 0.07), n))
    # ---- le travi del soffitto: due lunghe (lungo z) e le trasversali sopra i pilastri di lato
    for i, x in enumerate((-2.6, 2.6)):
        trave_h(f'trave_{i}', c, ac, (x, H - 0.2, Z0), (x, H - 0.2, Z1), alt=0.4, lar=0.22)
    for i, z in enumerate(PIL_Z):
        trave_h(f'traversa_{i}', c, ac, (X0, H - 0.2, z), (X1, H - 0.2, z), alt=0.4, lar=0.22, ruota=0)
        # le mensole a squadra tra pilastro e trave
        for s, xw in ((1, X0 + 0.25), (-1, X1 - 0.25)):
            asta(f'squadra_{i}_{s}', c, ac2, (xw, H - 1.1, z), (xw + s * 0.8, H - 0.4, z), 0.035)
    for x in (-2.6, 2.6):
        for z in PIL_Z:
            for dx in (-0.08, 0.08):
                for dz in (-0.08, 0.08):
                    ch.append(((x + dx, H - 0.405, z + dz), (0, -1, 0)))
    # ---- le croci di Sant'Andrea sui muri di lato (in alto, sopra le casse), con il corrente
    for lato, xw in ((-1, X0 + 0.05), (1, X1 - 0.05)):
        za, zb = PIL_Z
        scatola(f'corrente_{lato}', c, ac, (0.06, 0.16, zb - za), (xw, 2.15, (za + zb) / 2))
        for k, (y1, y2) in enumerate(((2.25, H - 0.45), (H - 0.45, 2.25))):
            asta(f'croce_{lato}_{k}', c, ac2, (xw, y1, za + 0.15), (xw, y2, zb - 0.15), 0.022)
        cilindro(f'croce_nodo_{lato}', c, ac2, 0.07, 0.03, (xw, (2.25 + H - 0.45) / 2, (za + zb) / 2), asse='x', seg=12)
        # e una croce piu' corta tra il pilastro e l'angolo di fondo
        asta(f'croce_fondo_{lato}', c, ac2, (xw, 2.25, Z0 + 0.3), (xw, H - 0.45, za - 0.15), 0.02)
    # ---- il corrente sul muro di fondo e davanti, sopra il telo
    scatola('corrente_fondo', c, ac, (W - 0.3, 0.14, 0.06), (0, H - 0.65, Z0 + 0.05))
    scatola('corrente_davanti', c, ac, (W - 0.3, 0.14, 0.06), (0, H - 0.65, Z1 - 0.05))
    # ---- la lamiera ondulata in basso su tutti i muri (sopra resta l'intonaco blu che si spella)
    hl = 1.15
    lamiera('lamiera_fondo', gs, la, W, hl, (0, 0, Z0 + 0.03), 0)
    lamiera('lamiera_davanti', gs, la, W, hl, (0, 0, Z1 - 0.03), math.pi, salta=(-5.3, -3.9))   # da dentro la porta e' a x 4.6
    lamiera('lamiera_dx', gs, la, D, hl, (X1 - 0.03, 0, 0), math.pi / 2)
    lamiera('lamiera_sx', gs, la, D, hl, (X0 + 0.03, 0, 0), -math.pi / 2)
    for nome, dim, pos in (('fondo', (W, 0.05, 0.06), (0, hl, Z0 + 0.04)), ('davanti', (W, 0.05, 0.06), (0, hl, Z1 - 0.04)),
                           ('dx', (0.06, 0.05, D), (X1 - 0.04, hl, 0)), ('sx', (0.06, 0.05, D), (X0 + 0.04, hl, 0))):
        scatola(f'lamiera_bordo_{nome}', c, ac2, dim, pos)
    # ---- la pedana di lamiera striata davanti al telo
    st = mat_acciaio('striata', (0.09, 0.095, 0.1), 0.25)
    scatola('pedana', c, st, (TELO['w'] + 1.4, 0.05, 1.6), (TELO['x'], 0.025, TELO['z'] + 0.55), smusso=0.006)
    for k in range(9):
        x = TELO['x'] - (TELO['w'] + 1.2) / 2 + k * (TELO['w'] + 1.2) / 8
        ch.append(((x, 0.05, TELO['z'] - 0.2), (0, 1, 0)))
        ch.append(((x, 0.05, TELO['z'] + 1.3), (0, 1, 0)))
    chiodi('chiodi', c, ac2, ch)
    # ---- le strisce di luce fredda sotto le travi (una e' rotta: spenta)
    fredda = materiale('luce_fredda', (0.8, 0.9, 1.0), 0.3, (0.75, 0.88, 1.0), 9.0)
    rotta = materiale('luce_rotta', (0.2, 0.22, 0.24), 0.4)
    for i, x in enumerate((-2.6, 2.6)):
        for k, (za, zb) in enumerate(((-4.2, -1.4), (0.6, 3.6))):
            m = rotta if (i, k) == (0, 1) else fredda
            scatola(f'striscia_{i}_{k}', c, m, (0.07, 0.03, zb - za), (x, H - 0.415, (za + zb) / 2))
            scatola(f'striscia_guscio_{i}_{k}', c, ac2, (0.12, 0.04, zb - za + 0.1), (x, H - 0.395, (za + zb) / 2))
    # ---- il neon rosso: ON AIR sul muro di destra, sopra la regia; EXIT sopra la porta
    neon = materiale('neon_rosso', (0.6, 0.03, 0.02), 0.3, (1.0, 0.06, 0.03), 14.0)
    tub = materiale('neon_spento', (0.08, 0.02, 0.02), 0.4)
    testo('neon_onair', c, neon, 'ON AIR', 0.42, (X1 - 0.06, 3.15, -1.6), (math.pi / 2, 0, -math.pi / 2), 0.02)
    scatola('neon_onair_fondo', c, ac, (0.04, 0.62, 1.95), (X1 - 0.03, 3.15, -1.6))
    testo('neon_exit', c, neon, 'EXIT', 0.22, (4.6, 2.72, Z1 - 0.08), (math.pi / 2, 0, math.pi), 0.015)
    scatola('neon_exit_scatola', c, tub, (0.72, 0.3, 0.06), (4.6, 2.72, Z1 - 0.035), smusso=0.005)
    segno('neon_onair', (X1 - 0.3, 3.15, -1.6))
    segno('neon_exit', (4.6, 2.72, Z1 - 0.3))
    # ---- le gabbie delle lampade industriali appese alle traverse (la luce la cuoce Blender)
    for i, (x, z) in enumerate(((-4.6, PIL_Z[1]), (4.0, PIL_Z[0]))):
        y = H - 0.95
        asta(f'gabbia_filo_{i}', c, ac2, (x, H - 0.4, z), (x, y + 0.2, z), 0.008)
        cilindro(f'gabbia_piatto_{i}', c, ac, 0.26, 0.04, (x, y + 0.18, z), r2=0.08, seg=24)
        for k in range(6):
            a = k * math.pi / 3
            asta(f'gabbia_{i}_{k}', c, ac2, (x + math.cos(a) * 0.2, y + 0.16, z + math.sin(a) * 0.2), (x + math.cos(a) * 0.07, y - 0.12, z + math.sin(a) * 0.07), 0.005)
        sfera(f'gabbia_bulbo_{i}', c, materiale('bulbo_caldo', (1, 0.8, 0.5), 0.2, (1.0, 0.62, 0.3), 25.0), 0.055, (x, y, z))
    G['ferro_luci'] = [((-2.6, H - 0.45, (-4.2 - 1.4) / 2), 2.8), ((2.6, H - 0.45, (-4.2 - 1.4) / 2), 2.8), ((2.6, H - 0.45, 2.1), 3.0)]


# ================================================================== le cose
def cassa(nome, w, h, d, pos, yaw, vivi=True):
    """Una cassa acustica: legno nero, il cono del woofer (a parte: nel sito pulsa) e il tweeter."""
    c = G['cose']
    le = mat_sporco('cassa', (0.02, 0.018, 0.017), 0.7, 0.35)
    gr = mat_sporco('griglia', (0.012, 0.012, 0.013), 0.9, 0.2)
    co = mat_sporco('cono', (0.035, 0.032, 0.03), 0.6, 0.15)
    x, y, z = pos
    b = scatola(nome, c, le, (w, h, d), (x, y + h / 2, z), yaw, 0.012)
    s, cs = math.sin(yaw), math.cos(yaw)
    fx, fz = s * (d / 2 + 0.004), cs * (d / 2 + 0.004)   # davanti, lungo la normale
    rw = min(w, h) * 0.34
    toro(nome + '_anello', c, gr, rw, rw * 0.08, (x + fx, y + h * 0.37, z + fz), (math.pi / 2, 0, yaw))
    wo = cilindro(nome + '_woofer' if not vivi else 'woofer_' + nome, G['vivi'] if vivi else c, co, rw * 0.95, rw * 0.3,
                  (x + fx * 0.9, y + h * 0.37, z + fz * 0.9), r2=rw * 0.25, rot=(math.pi / 2, 0, yaw), seg=28)
    cilindro(nome + '_tweeter', c, gr, rw * 0.3, 0.02, (x + fx, y + h * 0.8, z + fz), rot=(math.pi / 2, 0, yaw), seg=18)
    return b


def pila(i, x, z, yaw, n):
    y = 0
    for k in range(n):
        w, h = 0.66 - k * 0.07, 0.82 - k * 0.13
        cassa(f'pila{i}_{k}', w, h, 0.5, (x + (0.03 if k % 2 else 0), y, z), yaw + (0.06 if k % 2 else -0.04))
        y += h
    e = bpy.data.objects.new(f'sopra_{i}', None); G['segni'].objects.link(e); e.location = P(x, y, z)
    urto(f'pila{i}', x, z, 0.8, 0.7)


def urto(nome, x, z, w, d):
    e = bpy.data.objects.new('urto_' + nome, None); G['segni'].objects.link(e)
    e.location = P(x, 0, z); e['w'] = w; e['d'] = d


def segno(nome, pos):
    e = bpy.data.objects.new(nome, None); G['segni'].objects.link(e); e.location = P(*pos)


def tavolo(nome, cx, cz, w, d, ht, mat):
    c = G['cose']
    scatola(nome + '_piano', c, mat, (w, 0.05, d), (cx, ht - 0.025, cz), 0, 0.008)
    gm = mat_sporco('ferro', (0.03, 0.03, 0.032), 0.5, 0.4)
    for sx in (-1, 1):
        for sz in (-1, 1):
            scatola(f'{nome}_gamba{sx}{sz}', c, mat, (0.06, ht - 0.05, 0.06), (cx + sx * (w / 2 - 0.08), (ht - 0.05) / 2, cz + sz * (d / 2 - 0.08)))
    scatola(nome + '_traversa', c, mat, (w - 0.2, 0.05, 0.03), (cx, 0.25, cz - d / 2 + 0.08))
    urto(nome, cx, cz, w + 0.1, d + 0.1)


def mixer_grande(cx, y, cz):
    c = G['cose']
    co = mat_sporco('mixer', (0.07, 0.075, 0.08), 0.5, 0.25)
    ne = mat_sporco('nero', (0.012, 0.012, 0.014), 0.5, 0.2)
    W, D = 0.94, 0.52
    scatola('mixer_corpo', c, co, (W, 0.07, D), (cx, y + 0.035, cz), 0, 0.01)
    scatola('mixer_ponte', c, co, (W, 0.15, 0.1), (cx, y + 0.12, cz - D / 2 + 0.05), 0, 0.01)
    vu = materiale('vu', (0.6, 0.4, 0.15), 0.4, (1.0, 0.55, 0.18), 5.0)
    for i in range(3):
        scatola(f'vu_{i}', c, vu, (0.11, 0.06, 0.005), (cx - 0.18 + i * 0.18, y + 0.14, cz - D / 2 + 0.102))
    led = materiale('led_rosso', (0.5, 0.05, 0.03), 0.3, (1, 0.08, 0.05), 6.0)
    led2 = materiale('led_verde', (0.05, 0.5, 0.1), 0.3, (0.2, 1, 0.3), 5.0)
    tappi = [mat_sporco('tappo_rosso', (0.5, 0.04, 0.03), 0.4, 0.1), mat_sporco('tappo_bianco', (0.6, 0.6, 0.58), 0.4, 0.1), ne]
    for i in range(16):
        x = cx - W / 2 + 0.06 + i * 0.054
        scatola(f'fessura_{i}', c, ne, (0.008, 0.004, 0.16), (x, y + 0.072, cz + 0.13))
        scatola(f'cursore_{i}', c, tappi[(i // 4) % 3] if i % 5 else tappi[0], (0.03, 0.02, 0.016), (x, y + 0.082, cz + 0.07 + R.random() * 0.12), 0, 0.003)
        for k in range(4):
            cilindro(f'manopola_{i}_{k}', c, ne if k else tappi[1], 0.009, 0.016, (x, y + 0.078, cz - 0.17 + k * 0.055), seg=12)
        scatola(f'led_{i}', c, led if R.random() < 0.3 else led2, (0.006, 0.003, 0.006), (x, y + 0.072, cz - 0.215))


def scrivania():
    c = G['cose']
    le = mat_legno('legno_banco', (0.09, 0.05, 0.03), (0.2, 0.12, 0.07))
    cx, cz, ht = 1.1, -2.35, 0.82
    tavolo('banco', cx, cz, 2.7, 1.0, ht, le)
    mixer_grande(cx + 0.1, ht, cz + 0.02)
    ne = mat_sporco('nero', (0.012, 0.012, 0.014), 0.5, 0.2)
    gr = mat_sporco('grigio', (0.09, 0.09, 0.1), 0.5, 0.25)
    # i due mixer piccoli
    scatola('mixer_sx', c, gr, (0.4, 0.06, 0.28), (cx - 0.95, ht + 0.03, cz + 0.05), 0.08, 0.008)
    for i in range(6):
        for k in range(3):
            cilindro(f'msx_{i}_{k}', c, ne, 0.01, 0.018, (cx - 1.1 + i * 0.06, ht + 0.07, cz - 0.03 + k * 0.07), seg=10)
    scatola('mixer_dx', c, gr, (0.48, 0.07, 0.32), (cx + 0.95, ht + 0.035, cz + 0.12), -0.05, 0.008)
    pad = mat_sporco('pad', (0.15, 0.15, 0.16), 0.6, 0.1)
    for i in range(8):
        for k in range(2):
            scatola(f'pad_{i}_{k}', c, pad, (0.04, 0.01, 0.04), (cx + 0.77 + i * 0.05, ht + 0.075, cz + 0.06 + k * 0.08), 0, 0.003)
    # il monitor (lo schermo e' a parte: nel sito ci gira l'onda)
    mx, mz = cx + 1.0, cz - 0.3
    scatola('monitor_base', c, ne, (0.24, 0.015, 0.18), (mx, ht + 0.008, mz), 0, 0.004)
    asta('monitor_collo', c, ne, (mx, ht, mz - 0.03), (mx, ht + 0.2, mz - 0.03), 0.02)
    scatola('monitor_corpo', c, ne, (0.66, 0.42, 0.04), (mx, ht + 0.36, mz), 0, 0.006)
    em = materiale('schermo_monitor', (0.1, 0.12, 0.16), 0.3, (0.55, 0.75, 1.0), 0.9)
    piano('monitor_schermo', G['vivi'], em, 0.62, 0.38, (mx, ht + 0.36, mz + 0.0215), (math.pi / 2, 0, 0))
    # i microfoni a braccio
    cr = mat_sporco('cromo', (0.28, 0.28, 0.3), 0.3, 0.15)
    for i, (x, zm, ym) in enumerate(((cx - 0.75, cz + 0.05, 1.28), (cx + 0.15, cz + 0.12, 1.34), (cx + 1.25, cz + 0.15, 1.3))):
        zb = cz - 0.47
        scatola(f'morsa_{i}', c, ne, (0.06, 0.08, 0.06), (x, ht + 0.02, zb), 0, 0.005)
        gomito = (x + 0.08, ht + 0.62, zb + 0.12)
        asta(f'braccio_a_{i}', c, ne, (x, ht + 0.05, zb), gomito, 0.011)
        asta(f'braccio_a2_{i}', c, ne, (x + 0.03, ht + 0.05, zb + 0.02), (gomito[0] + 0.03, gomito[1], gomito[2] + 0.02), 0.006)
        testa = (x + 0.12, ym + 0.12, zm)
        asta(f'braccio_b_{i}', c, ne, gomito, testa, 0.009)
        sfera(f'molla_{i}', c, ne, 0.022, gomito)
        # il microfono, appeso alla sospensione
        cilindro(f'mic_{i}', c, ne, 0.03, 0.16, (testa[0], ym, testa[2]), seg=16)
        cilindro(f'griglia_mic_{i}', c, cr, 0.031, 0.07, (testa[0], ym + 0.1, testa[2]), seg=16)
        sfera(f'cupola_mic_{i}', c, cr, 0.031, (testa[0], ym + 0.135, testa[2]), seg=14)
        toro(f'sospensione_{i}', c, ne, 0.05, 0.004, (testa[0], ym + 0.03, testa[2]), (0, 0, 0))
        asta(f'aggancio_{i}', c, ne, testa, (testa[0], ym + 0.03, testa[2]), 0.006)
        if i == 0:   # il filtro anti-pop, nero
            pf = mat_sporco('popfilter', (0.01, 0.01, 0.012), 0.9, 0.05)
            toro('popfilter_anello', c, ne, 0.075, 0.005, (testa[0] + 0.05, ym + 0.08, testa[2] + 0.12), (math.pi / 2 - 0.2, 0, 0.5))
            cilindro('popfilter_rete', c, pf, 0.072, 0.003, (testa[0] + 0.05, ym + 0.08, testa[2] + 0.12), rot=(math.pi / 2 - 0.2, 0, 0.5), seg=24)
            cavo('popfilter_collo', c, ne, [(x + 0.02, ht + 0.3, zb + 0.05), (x + 0.1, ht + 0.4, zb + 0.4), (testa[0] + 0.05, ym + 0.02, testa[2] + 0.1)], 0.004)
        # il filo del microfono, giu' fino a terra
        cavo(f'filo_mic_{i}', c, ne, [(testa[0], ym - 0.08, testa[2]), (x + 0.05, ht + 0.35, zb + 0.05), (x, ht - 0.1, zb - 0.05),
                                      (x - 0.1, 0.25, zb - 0.1), (x - 0.3 + i * 0.2, 0.01, zb + 0.2 + i * 0.3)], 0.005)
    # le cuffie appese al bordo del banco
    hx, hz = cx - 0.55, cz + 0.5
    toro('cuffie_archetto', c, ne, 0.09, 0.009, (hx, ht + 0.0, hz + 0.01), (0, math.pi / 2, 0), 0.5)
    for s in (-1, 1):
        cilindro(f'cuffie_padiglione{s}', c, ne, 0.045, 0.035, (hx + s * 0.09, ht - 0.08, hz + 0.02), asse='x', seg=18)
    cavo('cuffie_filo', c, ne, [(hx - 0.09, ht - 0.1, hz + 0.03), (hx - 0.15, 0.4, hz + 0.1), (hx - 0.1, 0.01, hz + 0.6), (hx - 0.6, 0.01, hz + 1.2)], 0.003)


def regia_dj():
    c = G['cose']
    le = mat_legno('legno_dj', (0.12, 0.07, 0.04), (0.24, 0.15, 0.09))
    cx, cz, ht = 4.6, -1.7, 0.88
    tavolo('dj', cx, cz, 2.3, 1.15, ht, le)
    ne = mat_sporco('nero', (0.012, 0.012, 0.014), 0.5, 0.2)
    gr = mat_sporco('grigio', (0.09, 0.09, 0.1), 0.5, 0.25)
    pi_ = mat_sporco('piatto', (0.02, 0.02, 0.022), 0.4, 0.1)
    cr = mat_sporco('cromo', (0.28, 0.28, 0.3), 0.3, 0.15)
    rosso = materiale('etichetta', (0.5, 0.06, 0.04), 0.6)
    for i, x in enumerate((cx - 0.6, cx + 0.6)):
        scatola(f'giradischi_{i}', c, gr, (0.48, 0.1, 0.37), (x, ht + 0.05, cz), 0.03 * (1 if i else -1), 0.01)
        cilindro(f'piatto_{i}', c, pi_, 0.155, 0.022, (x - 0.04, ht + 0.112, cz), seg=40)
        cilindro(f'disco_{i}', c, ne, 0.15, 0.004, (x - 0.04, ht + 0.125, cz), seg=40)
        cilindro(f'etichetta_{i}', c, rosso, 0.045, 0.005, (x - 0.04, ht + 0.127, cz), seg=24)
        cilindro(f'perno_{i}', c, cr, 0.022, 0.02, (x + 0.17, ht + 0.11, cz - 0.12), seg=12)
        asta(f'braccio_{i}', c, cr, (x + 0.17, ht + 0.125, cz - 0.12), (x + 0.12, ht + 0.13, cz + 0.12), 0.005)
        scatola(f'testina_{i}', c, ne, (0.02, 0.012, 0.04), (x + 0.115, ht + 0.13, cz + 0.135), 0.3)
        led = materiale('led_rosso', (0.5, 0.05, 0.03), 0.3, (1, 0.08, 0.05), 6.0)
        cilindro(f'luce_puntina_{i}', c, led, 0.006, 0.01, (x - 0.21, ht + 0.105, cz - 0.15), seg=8)
    scatola('mixer_dj', c, ne, (0.28, 0.09, 0.36), (cx, ht + 0.045, cz), 0, 0.008)
    for k in range(4):
        for j in range(2):
            cilindro(f'dj_manopola_{k}_{j}', c, gr, 0.011, 0.016, (cx - 0.05 + j * 0.1, ht + 0.1, cz - 0.12 + k * 0.06), seg=10)
    scatola('dj_crossfader', c, cr, (0.06, 0.02, 0.015), (cx + 0.02, ht + 0.1, cz + 0.14), 0, 0.003)
    # le cuffie del dj appese di lato, e un'altra pila di cose sotto
    toro('cuffie2', c, ne, 0.085, 0.009, (cx + 1.1, ht - 0.02, cz + 0.2), (math.pi / 2, 0, math.pi / 2), 0.5)
    for s in (-1, 1):
        cilindro(f'cuffie2_p{s}', c, ne, 0.042, 0.03, (cx + 1.17, ht - 0.1, cz + 0.2 + s * 0.085), asse='z', seg=16)
    scatola('pc_sotto', c, ne, (0.2, 0.42, 0.45), (cx - 0.7, 0.21, cz - 0.2), 0.1, 0.01)
    led = materiale('led_blu', (0.05, 0.1, 0.5), 0.3, (0.2, 0.4, 1), 6.0)
    cilindro('pc_led', c, led, 0.008, 0.005, (cx - 0.68, 0.36, cz + 0.03), asse='z', seg=10)
    # il tavolo alto contro il muro di destra, con la roba sopra
    tavolo('alto', 6.25, -3.75, 1.35, 0.8, 1.02, mat_legno('legno_dj', (0.12, 0.07, 0.04), (0.24, 0.15, 0.09)))
    scatola('alto_aggeggio', c, ne, (0.5, 0.08, 0.3), (6.2, 1.06, -3.8), 0.2, 0.01)
    scatola('alto_scatola', c, gr, (0.3, 0.12, 0.22), (6.6, 1.08, -3.55), -0.4, 0.01)
    for i in range(5):
        cavo(f'alto_cavo_{i}', c, ne, [(6.0 + i * 0.12, 1.03, -3.45), (6.0 + i * 0.1, 0.6, -3.35 + i * 0.02), (5.9 + i * 0.2, 0.01, -3.0 + i * 0.25)], 0.005)
    # i cavi del dj
    for i in range(5):
        a = (cx - 0.8 + i * 0.4, ht, cz - 0.55)
        cavo(f'dj_cavo_{i}', c, ne, [a, (a[0], ht - 0.3, a[2] - 0.05), (a[0] + 0.1, 0.02, a[2] + 0.3), (a[0] - 0.4 + i * 0.3, 0.01, a[2] + 1.2 + i * 0.2)], 0.005)


def telo():
    c, v = G['cose'], G['vivi']
    T = TELO
    ne = mat_sporco('ferro', (0.03, 0.03, 0.032), 0.5, 0.4)
    top = T['y0'] + T['h']
    # i due sostegni coi treppiedi e la traversa
    for i, x in enumerate((T['x'] - T['w'] / 2 - 0.12, T['x'] + T['w'] / 2 + 0.12)):
        asta(f'sostegno_{i}', c, ne, (x, 0.55, T['z'] - 0.05), (x, top + 0.2, T['z'] - 0.05), 0.018)
        for k in range(3):
            a = k * 2 * math.pi / 3 + 0.4
            asta(f'piede_{i}_{k}', c, ne, (x, 0.6, T['z'] - 0.05), (x + math.cos(a) * 0.48, 0.01, T['z'] - 0.05 + math.sin(a) * 0.48), 0.012)
        cilindro(f'manicotto_{i}', c, ne, 0.03, 0.08, (x, top + 0.08, T['z'] - 0.05), seg=12)
    asta('traversa', c, ne, (T['x'] - T['w'] / 2 - 0.2, top + 0.08, T['z'] - 0.05), (T['x'] + T['w'] / 2 + 0.2, top + 0.08, T['z'] - 0.05), 0.016)
    pinze = []
    for k in range(8):
        x = T['x'] - T['w'] / 2 + 0.1 + k * (T['w'] - 0.2) / 7
        scatola(f'pinza_{k}', c, ne, (0.05, 0.1, 0.05), (x, top + 0.02, T['z'] - 0.03), 0, 0.006)
        pinze.append(x)
    # il telo: le pieghe verticali, il bordo alto che cala tra una pinza e l'altra, il fondo che si apre
    nx, ny = 90, 60
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=nx, y_segments=ny, size=0.5)
    W_, H_ = T['w'], T['h']
    for vv in bm.verts:
        u, w = vv.co.x + 0.5, vv.co.y + 0.5   # u da sinistra a destra, w dal basso in alto
        x = (u - 0.5) * W_
        y = (w - 0.5) * H_
        piega = 0.03 * math.sin(u * 37 + 1.3) * (0.4 + 0.6 * (1 - w)) + 0.012 * math.sin(u * 91 + w * 3) + 0.02 * math.sin(u * 13 + 0.5)
        dist = min(abs((T['x'] + x) - p_) for p_ in pinze)
        cala = max(0.0, 1 - (1 - w) * 14) * (dist ** 2) * 0.35
        y -= cala
        fondo = max(0.0, 0.15 - w) * 0.5
        vv.co = (x, y, piega + fondo)
    me = bpy.data.meshes.new('schermo'); bm.normal_update(); bm.to_mesh(me); bm.free()
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    ob = bpy.data.objects.new('schermo', me); v.objects.link(ob); me.materials.append(mat_telo())
    ob.location = P(T['x'], T['y0'] + T['h'] / 2, T['z']); ob.rotation_euler = (math.pi / 2, 0, 0)
    urto('telo', T['x'], T['z'] - 0.1, T['w'] + 0.9, 1.0)


def proiettore():
    c = G['cose']
    ne = mat_sporco('proiettore', (0.05, 0.05, 0.055), 0.5, 0.3)
    vt = materiale('lente', (0.1, 0.12, 0.15), 0.2, (0.8, 0.85, 1.0), 4.0)
    x, y, z = TELO['x'], H - 0.62, 0.6
    asta('proiettore_asta', c, ne, (x, H, z), (x, y + 0.08, z), 0.02)
    scatola('proiettore_staffa', c, ne, (0.3, 0.02, 0.26), (x, y + 0.08, z), 0, 0.004)
    scatola('proiettore', c, ne, (0.36, 0.13, 0.32), (x, y, z), 0, 0.02)
    cilindro('proiettore_obiettivo', c, ne, 0.045, 0.06, (x + 0.08, y, z - 0.18), asse='z', seg=20)
    cilindro('proiettore_lente', c, vt, 0.035, 0.005, (x + 0.08, y, z - 0.212), asse='z', seg=20)
    segno('proiettore_luce', (x + 0.08, y, z - 0.22))


def telecamera():
    c = G['cose']
    ne = mat_sporco('nero', (0.012, 0.012, 0.014), 0.5, 0.2)
    cx, cz, hy = 4.55, -3.9, 1.5
    for k in range(3):
        a = k * 2 * math.pi / 3 + 0.2
        asta(f'treppiede_{k}', c, ne, (cx, hy - 0.1, cz), (cx + math.cos(a) * 0.5, 0.01, cz + math.sin(a) * 0.5), 0.014)
    asta('treppiede_colonna', c, ne, (cx, hy - 0.45, cz), (cx, hy, cz), 0.02)
    scatola('camera_corpo', c, ne, (0.15, 0.12, 0.13), (cx, hy + 0.08, cz), 0.5, 0.01)
    cilindro('camera_obiettivo', c, ne, 0.04, 0.12, (cx - 0.05, hy + 0.08, cz + 0.1), rot=(math.pi / 2, 0, -0.5 + math.pi), seg=18)
    scatola('camera_mirino', c, ne, (0.05, 0.05, 0.06), (cx + 0.03, hy + 0.16, cz - 0.03), 0.5)
    led = materiale('led_rosso', (0.5, 0.05, 0.03), 0.3, (1, 0.08, 0.05), 6.0)
    cilindro('camera_rec', c, led, 0.006, 0.006, (cx + 0.02, hy + 0.13, cz + 0.06), asse='z', seg=8)
    urto('telecamera', cx, cz, 0.9, 0.9)
    # l'asta del microfono vicino al muro di destra
    x, z = 6.55, -4.55
    for k in range(3):
        a = k * 2 * math.pi / 3
        asta(f'asta_mic_piede_{k}', c, ne, (x, 0.2, z), (x + math.cos(a) * 0.3, 0.01, z + math.sin(a) * 0.3), 0.01)
    asta('asta_mic', c, ne, (x, 0.2, z), (x, 1.7, z), 0.011)
    asta('asta_mic_giraffa', c, ne, (x, 1.7, z), (x - 0.25, 1.85, z + 0.2), 0.008)
    cilindro('asta_mic_mic', c, ne, 0.022, 0.16, (x - 0.27, 1.86, z + 0.22), rot=(1.1, 0, 0.8), seg=12)
    urto('asta_mic', x, z, 0.6, 0.6)


def sgabello():
    c = G['cose']
    le = mat_legno('legno_sgabello', (0.1, 0.07, 0.05), (0.18, 0.13, 0.09))
    x, z = -2.7, -2.9
    cilindro('sgabello_seduta', c, le, 0.19, 0.05, (x, 0.5, z), seg=24)
    for k in range(3):
        a = k * 2 * math.pi / 3 + 0.3
        asta(f'sgabello_gamba_{k}', c, le, (x + math.cos(a) * 0.1, 0.48, z + math.sin(a) * 0.1), (x + math.cos(a) * 0.24, 0.0, z + math.sin(a) * 0.24), 0.02)
    toro('sgabello_anello', c, le, 0.17, 0.012, (x, 0.2, z), (0, 0, 0))
    urto('sgabello', x, z, 0.5, 0.5)


def cassette():
    c = G['cose']
    for i, (x, y, z, ry) in enumerate(((-5.6, 0, 4.4, 0.3), (-4.9, 0, 4.55, -0.2), (-5.3, 0.46, 4.45, 0.1), (5.9, 0, 4.4, 0.5))):
        m = mat_legno(f'legno_cassetta{i % 2}', (0.16, 0.1, 0.05), (0.3, 0.2, 0.11))
        for k in range(4):
            for s in (-1, 1):
                dx, dz = math.cos(ry), -math.sin(ry)
                ox, oz = math.sin(ry) * 0.2 * s, math.cos(ry) * 0.2 * s
                scatola(f'cassetta{i}_doga{k}{s}', c, m, (0.62, 0.09, 0.02), (x + ox, y + 0.06 + k * 0.11, z + oz), ry)
        for s in (-1, 1):
            scatola(f'cassetta{i}_fianco{s}', c, m, (0.02, 0.44, 0.42), (x + math.cos(ry) * 0.3 * s, y + 0.22, z - math.sin(ry) * 0.3 * s), ry)
        scatola(f'cassetta{i}_fondo', c, m, (0.62, 0.02, 0.42), (x, y + 0.01, z), ry)
    urto('cassette', -5.25, 4.45, 1.6, 0.8)
    urto('cassetta', 5.9, 4.4, 0.8, 0.7)


def soffitto():
    c = G['cose']
    tu = mat_sporco('tubo', (0.1, 0.085, 0.075), 0.5, 0.4)
    for i, (z, y, r) in enumerate(((-3.3, H - 0.18, 0.07), (-2.8, H - 0.22, 0.05), (3.2, H - 0.2, 0.09))):
        asta(f'tubo_{i}', c, tu, (X0, y, z), (X1, y, z), r)
        for x in (-5, -1, 3):
            scatola(f'tubo_staffa_{i}_{x}', c, tu, (0.04, H - y, 0.04), (x, y + (H - y) / 2, z))
    asta('tubo_angolo', c, tu, (X1 - 0.15, 0, Z0 + 0.15), (X1 - 0.15, H, Z0 + 0.15), 0.08)
    # il cavo rosso lungo il muro di destra, in alto (come nel riferimento)
    rosso = mat_sporco('cavo_rosso', (0.35, 0.03, 0.03), 0.5, 0.1)
    pts = [(X1 - 0.04, H - 0.35 - 0.12 * math.sin(i * 1.3) ** 2, Z0 + i * 1.25) for i in range(9)]
    cavo('cavo_rosso', c, rosso, [(3.0, H - 0.3, Z0 + 0.04), (5.5, H - 0.45, Z0 + 0.04), (X1 - 0.04, H - 0.35, Z0 + 0.3)] + pts[1:], 0.012)
    # la lampadina: il filo (la lampadina e la sua luce le fa il sito)
    lx, ly, lz = -2.0, H - 1.25, 0.6
    asta('lampadina_filo', c, materiale('filo', (0.01, 0.01, 0.01), 0.6), (lx, H, lz), (lx, ly + 0.07, lz), 0.005)
    cilindro('lampadina_portalampada', c, mat_sporco('nero', (0.012, 0.012, 0.014), 0.5, 0.2), 0.022, 0.06, (lx, ly + 0.07, lz), seg=12)
    segno('lampadina', (lx, ly, lz))


def casse_alte():
    """Le due casse grandi appese al muro di fondo, ai lati del telo."""
    c = G['cose']
    ne = mat_sporco('ferro', (0.03, 0.03, 0.032), 0.5, 0.4)
    for i, x in enumerate((-4.4, 3.4)):
        y = 2.7
        cassa(f'alta_{i}', 0.62, 0.95, 0.42, (x, y, Z0 + 0.32), 0.0)
        scatola(f'alta_staffa_{i}', c, ne, (0.4, 0.04, 0.3), (x, y - 0.03, Z0 + 0.15))
        scatola(f'alta_staffa_m_{i}', c, ne, (0.4, 0.3, 0.03), (x, y - 0.17, Z0 + 0.015))


def terra():
    """Fogli, palle di carta, lattine, buste di plastica: per terra, lontano dai mobili."""
    c = G['cose']
    occupato = [(1.1, -2.35, 1.5, 0.65), (4.6, -1.7, 1.25, 0.7), (6.25, -3.75, 0.8, 0.5), (TELO['x'], TELO['z'], 2.8, 0.6)]
    def libero(x, z):
        return all(abs(x - a) > w or abs(z - b) > d for a, b, w, d in occupato) and X0 + 0.3 < x < X1 - 0.3 and Z0 + 0.4 < z < Z1 - 0.4
    carta = mat_carta()
    n = 0
    while n < 70:
        # piu' fogli verso il centro e davanti al banco, come nel riferimento
        x = R.gauss(0.6, 3.3); z = R.gauss(-0.6, 2.4)
        if not libero(x, z):
            continue
        ob = scatola(f'foglio_{n}', c, carta, (0.21, 0.0015, 0.297), (x, 0.002 + n * 0.0002, z), R.random() * math.pi * 2)
        if R.random() < 0.35:   # qualcuno piegato
            ob.rotation_euler.x = (R.random() - 0.5) * 0.12
        n += 1
    for i in range(10):
        x, z = R.uniform(-5, 5.5), R.uniform(-3.5, 4)
        if libero(x, z):
            sfera(f'pallina_{i}', c, carta, 0.04, (x, 0.035, z), seg=8, rumore=0.5)
    lat = mat_sporco('lattina', (0.25, 0.26, 0.28), 0.35, 0.3)
    for i, (x, z) in enumerate(((-2.0, 1.5), (-3.3, -0.4), (2.6, 0.9), (-0.6, 2.8), (5.6, 1.2))):
        cilindro(f'lattina_{i}', c, lat, 0.033, 0.12, (x, 0.033, z), rot=(math.pi / 2, 0, R.random() * 3), seg=14)
    bu = mat_sporco('busta', (0.5, 0.52, 0.55), 0.4, 0.1)
    for i, (x, z, s) in enumerate(((-3.6, 0.9, 0.3), (5.9, -0.2, 0.25), (-1.0, 3.5, 0.22))):
        sfera(f'busta_{i}', c, bu, s, (x, 0.05, z), sca=(1.2, 0.25, 0.9), seg=12, rumore=0.6)
    # i cavi che attraversano il pavimento
    ne = mat_sporco('nero', (0.012, 0.012, 0.014), 0.5, 0.2)
    for i in range(7):
        a = (R.uniform(-1, 3), 0.008, R.uniform(-1.6, -1.0))
        b = (R.uniform(-5, 6), 0.008, R.uniform(-1, 3.5))
        mid = [((a[0] * (4 - k) + b[0] * k) / 4 + R.uniform(-0.6, 0.6), 0.008, (a[2] * (4 - k) + b[2] * k) / 4 + R.uniform(-0.5, 0.5)) for k in range(1, 4)]
        cavo(f'cavo_terra_{i}', c, ne, [a] + mid + [b], 0.006)


def luci():
    c = G['luci']
    sc = bpy.context.scene
    w = bpy.data.worlds.new('mondo'); sc.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    bg = w.node_tree.nodes.get('Background')
    bg.inputs['Color'].default_value = (0.004, 0.006, 0.012, 1); bg.inputs['Strength'].default_value = 1.0

    def area(nome, pos, verso, colore, potenza, sx, sy=None):
        l = bpy.data.lights.new(nome, 'AREA'); l.energy = potenza; l.color = colore
        l.shape = 'RECTANGLE'; l.size = sx; l.size_y = sy or sx
        o = bpy.data.objects.new(nome, l); c.objects.link(o); o.location = P(*pos); o.rotation_euler = guarda(P(*pos), P(*verso))
        return o

    def punto(nome, pos, colore, potenza, r=0.05):
        l = bpy.data.lights.new(nome, 'POINT'); l.energy = potenza; l.color = colore; l.shadow_soft_size = r
        o = bpy.data.objects.new(nome, l); c.objects.link(o); o.location = P(*pos)
        return o

    def faro(nome, pos, verso, colore, potenza, ang, r=0.05):
        l = bpy.data.lights.new(nome, 'SPOT'); l.energy = potenza; l.color = colore; l.spot_size = ang; l.spot_blend = 0.6; l.shadow_soft_size = r
        o = bpy.data.objects.new(nome, l); c.objects.link(o); o.location = P(*pos); o.rotation_euler = guarda(P(*pos), P(*verso))
        return o

    # la luna dalla finestra: blu, forte, entra di traverso
    area('luna', (X0 - 2.2, 3.4, -2.5), (X0 + 3, 0, -1.5), (0.45, 0.6, 1.0), 900, 2.6, 2.2)
    # il telo verde e' la cosa piu' illuminata della stanza (come nel riferimento)
    area('telo_luce', (TELO['x'], H - 0.15, TELO['z'] + 2.2), (TELO['x'], 1.8, TELO['z']), (0.85, 0.95, 1.0), 230, 3.4, 0.6)
    # il proiettore: un fascio sul telo
    faro('fascio', (TELO['x'] + 0.08, H - 0.62, 0.38), (TELO['x'], 2.05, TELO['z']), (0.9, 0.92, 1.0), 260, math.radians(34), 0.03)
    # il banco: una luce fredda dall'alto
    area('banco_luce', (1.4, H - 0.2, -1.6), (1.2, 0.8, -2.4), (0.7, 0.82, 1.0), 160, 1.6, 0.8)
    # la regia del dj, piu' blu
    area('dj_luce', (5.0, H - 0.3, -0.6), (4.6, 0.9, -1.8), (0.4, 0.55, 1.0), 130, 1.4, 0.6)
    # la lampadina della stanza di prima: calda
    punto('lampadina_luce', (-2.0, H - 1.3, 0.6), (1.0, 0.62, 0.32), 45, 0.04)
    # un riempimento blu che cade dall'alto, per non lasciare nulla nero pece
    area('riempimento', (0, H - 0.05, 1.0), (0, 0, 1.0), (0.35, 0.5, 0.9), 60, 9, 6)
    # la luce dal muro di destra in fondo (dietro la regia)
    area('fondo_dx', (6.6, 3.2, -4.6), (3.0, 1.0, -1.0), (0.4, 0.55, 1.0), 90, 0.8, 0.8)
    # il ferro: le strisce di luce fredda sotto le travi (lunghe e strette, verso il basso)
    for i, (pos, L) in enumerate(G.get('ferro_luci', [])):
        area(f'striscia_luce_{i}', pos, (pos[0], 0, pos[2]), (0.72, 0.86, 1.0), 140, 0.08, L)
    # le gabbie delle lampade industriali: calde, basse
    punto('gabbia_luce_0', (-4.6, H - 1.0, PIL_Z[1]), (1.0, 0.6, 0.3), 35, 0.05)
    punto('gabbia_luce_1', (4.0, H - 1.0, PIL_Z[0]), (1.0, 0.6, 0.3), 30, 0.05)
    # il riverbero rosso dei neon
    punto('neon_onair_luce', (X1 - 0.35, 3.1, -1.6), (1.0, 0.08, 0.04), 22, 0.4)
    punto('neon_exit_luce', (4.6, 2.65, Z1 - 0.3), (1.0, 0.08, 0.04), 8, 0.2)


def anteprima(a):
    sc = bpy.context.scene
    tipo = gpu(sc)
    sc.cycles.samples = a.campioni; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = -0.3
    sc.render.resolution_x = a.larghezza; sc.render.resolution_y = round(a.larghezza * 9 / 16)
    cam = bpy.data.cameras.new('cam'); co = bpy.data.objects.new('cam', cam); G['luci'].objects.link(co); sc.camera = co
    radice, est = os.path.splitext(os.path.abspath(a.anteprima))
    nomi = a.camera.split(',')
    for nome in nomi:
        da, verso, mm = CAMERE[nome]
        co.location = P(*da); co.rotation_euler = guarda(P(*da), P(*verso)); cam.lens = mm
        sc.render.filepath = radice + ('-' + nome if len(nomi) > 1 else '') + est
        bpy.ops.render.render(write_still=True)
        print('RENDER', tipo, sc.render.filepath)


def costruisci():
    azzera()
    for k in ('guscio', 'cose', 'vivi', 'segni', 'luci'):
        G[k] = collezione(k.upper())
    guscio()
    ferro()
    telo(); proiettore(); scrivania(); regia_dj(); telecamera(); sgabello(); cassette(); soffitto(); casse_alte()
    for i, (x, z, yaw, n) in enumerate(((-6.55, 0.4, math.pi / 2, 3), (-6.55, 1.5, math.pi / 2, 2), (-6.55, 3.2, math.pi / 2, 3),
                                        (6.55, 0.6, -math.pi / 2, 2), (6.55, 1.8, -math.pi / 2, 3), (-5.6, -4.5, 0.2, 2))):
        pila(i, x, z, yaw, n)
    terra()
    luci()
    segno('ingresso', (4.5, 1.6, 3.6))
    print('OGGETTI', len(bpy.data.objects))


if __name__ == '__main__':
    a = args()
    costruisci()
    if a.salva:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(a.salva))
    if a.anteprima:
        anteprima(a)
    if a.esporta:
        sys.modules.pop('cuoci', None)
        import cuoci
        cuoci.esporta(os.path.abspath(a.esporta), a.lato, a.campioni, a.guadagno)
