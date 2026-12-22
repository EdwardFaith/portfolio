"""LA SALA DI RADIO KAOSS (il guscio di stanza/room.js) — rifatta in Blender con il ferro dell'hangar.

Le misure sono quelle di stanza/room.js (12 x 10, alta 4,2; due finestre sul muro di fondo, la porta
sul muro davanti): le cose della sala (sala.js) restano dove sono. Le carte da parati, il pavimento
e il soffitto sono le stesse immagini del sito (kaoss3d/tex/desktop/sala-*.webp); sopra: pilastri
d'acciaio a H, travi chiodate, il corrente in alto, la lamiera ondulata in basso, le finestre di ferro.

La luce qui NON si cuoce tutta: nella sala la lampadina oscilla e il sole rosso entra dalle finestre
con le ombre vere (luce.js). Si cuociono:
  sala-colore.webp    il colore (con un po' di occlusione negli angoli)
  sala-luce.webp      la luce che rimbalza (lightMap di three): il rosso del sole sul pavimento che
                      risale sui muri, il caldo della lampadina; il guadagno sta negli extras del glb
  sala.glb            il guscio (Draco, con le normali: nel sito prende le luci vere e le ombre)

  blender --background --factory-startup --python sala.py -- [--anteprima F.png --camera a,b] [--esporta CARTELLA]
"""
import bpy, bmesh, sys, os, math, argparse
QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
sys.modules.pop('attrezzi', None)
from attrezzi import *
from attrezzi import _bm_ob, Albero
from stanza import mat_acciaio, trave_h, chiodi, lamiera
from mathutils import Vector

L, D, H, T = 12.0, 10.0, 4.2, 0.25
X0, X1, Z0, Z1 = -L / 2, L / 2, -D / 2, D / 2
FINESTRE = [dict(x=-2.6, w=1.7, y0=1.0, y1=3.0), dict(x=2.6, w=1.7, y0=1.0, y1=3.0)]
PORTA = dict(x=-3.5, w=1.0, h=2.15)
TEX = os.path.normpath(os.path.join(QUI, '..', '..', 'tex', 'desktop'))
SOLE_DA = Vector((55, 5, -170)) * 0.12          # notte.js SUN_FROM, come in luce.js
TRAVI_Z = (-3.4, -1.0, 1.4, 3.8)                # le travi del soffitto di prima, ora d'acciaio

CAMERE = {   # in three: posizione, dove guarda, obiettivo mm
    'fondo': ((5.2, 1.7, 4.4), (-2.0, 1.4, -3.0), 20),
    'davanti': ((-5.2, 1.7, -4.2), (2.0, 1.3, 3.0), 20),
    'finestre': ((0.0, 1.6, 2.5), (0.0, 2.0, -5.0), 22),
    'soffitto': ((0.0, 1.4, 3.5), (0.0, 4.0, -2.0), 18),
}
G = {}


def args():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument('--anteprima'); p.add_argument('--camera', default='fondo')
    p.add_argument('--esporta'); p.add_argument('--lato', type=int, default=4096)
    p.add_argument('--campioni', type=int, default=96); p.add_argument('--larghezza', type=int, default=1280)
    p.add_argument('--salva')
    return p.parse_args(argv)


def lin(hexc):
    c = [((hexc >> s) & 255) / 255 for s in (16, 8, 0)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


# ================================================================== i materiali con le immagini del sito
def mat_img(nome, colore, rilievo=None, forza=0.35, tinta=None):
    m = bpy.data.materials.get(nome)
    if m:
        return m
    m = bpy.data.materials.new(nome); A = Albero(m)
    uv = A.nodo('ShaderNodeUVMap'); uv.uv_map = 'tex'
    t = A.nodo('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(TEX, colore)); t.interpolation = 'Cubic'
    A.unisci(uv.outputs['UV'], t.inputs['Vector'])
    A.colore(A.mescola(t.outputs['Color'], tinta, 1.0, 'MULTIPLY') if tinta else t.outputs['Color'])
    if rilievo:
        h = A.nodo('ShaderNodeTexImage'); h.image = bpy.data.images.load(os.path.join(TEX, rilievo))
        h.image.colorspace_settings.name = 'Non-Color'
        A.unisci(uv.outputs['UV'], h.inputs['Vector'])
        A.rilievo(h.outputs['Color'], forza, 0.01)
    A.bsdf.inputs['Roughness'].default_value = 0.9
    return m


def mat_bordo():
    """L'intonaco dentro lo spessore del muro (le spalle delle finestre e della porta)."""
    m = bpy.data.materials.get('bordo')
    if m:
        return m
    m = bpy.data.materials.new('bordo'); A = Albero(m); p = A.pos()
    c = A.mescola((0.16, 0.13, 0.11), (0.3, 0.26, 0.22), A.rampa(A.rumore(p, 6, 8), [(0.3, (0, 0, 0)), (0.75, (1, 1, 1))]))
    A.colore(c); A.bsdf.inputs['Roughness'].default_value = 0.95
    return m


# ================================================================== il guscio: solo le facce che si vedono
FACCE = {'+x': (0, 1), '-x': (0, -1), '+y': (1, 1), '-y': (1, -1), '+z': (2, 1), '-z': (2, -1)}


def blocco(nome, mat, a, b, tieni, uvf):
    """Un parallelepipedo da a a b (in three), con solo le facce in `tieni`. uvf(x, y, z, faccia) -> (u, v)."""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new('tex')
    lo = [min(a[i], b[i]) for i in range(3)]; hi = [max(a[i], b[i]) for i in range(3)]
    for f in tieni:
        ax, s = FACCE[f]
        k = hi[ax] if s > 0 else lo[ax]
        u, v = [i for i in range(3) if i != ax]
        ang = [(lo[u], lo[v]), (hi[u], lo[v]), (hi[u], hi[v]), (lo[u], hi[v])]
        pts = []
        for cu, cv in ang:
            q = [0, 0, 0]; q[ax] = k; q[u] = cu; q[v] = cv
            pts.append(q)
        vs = [bm.verts.new(P(*q)) for q in pts]
        fa = bm.faces.new(vs)
        fa.normal_update()
        n = fa.normal
        atteso = P(*[s if i == ax else 0 for i in range(3)])
        if n.dot(atteso) < 0:
            fa.normal_flip()
        for lp in fa.loops:
            c = lp.vert.co
            lp[uvl].uv = uvf(c.x, c.z, -c.y, f)
    return _bm_ob(nome, bm, mat, G['guscio'], (0, 0, 0), (0, 0, 0))


def guscio():
    mf = mat_img('muro_fondo', 'sala-3.webp', 'sala-7.webp')
    ms = mat_img('muro_sx', 'sala-11.webp', 'sala-15.webp')
    md = mat_img('muro_dx', 'sala-19.webp', 'sala-23.webp')
    mv = mat_img('muro_davanti', 'sala-27.webp', 'sala-31.webp')
    pa = mat_img('pavimento', 'sala-32.webp', 'sala-33.webp', 0.5)
    so = mat_img('soffitto', 'sala-34.webp', 'sala-35.webp', 0.25)
    bo = mat_bordo()
    # come stanza/room.js: la carta del muro di fondo va da x -6 a 6, quella di sinistra da z 5 a -5, ...
    uf = lambda x, y, z, f: ((x + 6) / L, y / H)
    us = lambda x, y, z, f: ((5 - z) / D, y / H)
    ud = lambda x, y, z, f: ((z + 5) / D, y / H)
    uv_ = lambda x, y, z, f: ((6 - x) / L, y / H)
    ub = lambda x, y, z, f: ((x + z) * 0.3, (y + z) * 0.3)
    zf = (Z0 - T, Z0)
    # il muro di fondo con le due finestre
    (fa, fb) = FINESTRE
    xa0, xa1 = fa['x'] - fa['w'] / 2, fa['x'] + fa['w'] / 2
    xb0, xb1 = fb['x'] - fb['w'] / 2, fb['x'] + fb['w'] / 2
    y0, y1 = fa['y0'], fa['y1']
    blocco('fondo_sotto', mf, (X0, 0, zf[0]), (X1, y0, zf[1]), ['+z'], uf)
    blocco('fondo_sopra', mf, (X0, y1, zf[0]), (X1, H, zf[1]), ['+z'], uf)
    blocco('fondo_a', mf, (X0, y0, zf[0]), (xa0, y1, zf[1]), ['+z'], uf)
    blocco('fondo_b', mf, (xa1, y0, zf[0]), (xb0, y1, zf[1]), ['+z'], uf)
    blocco('fondo_c', mf, (xb1, y0, zf[0]), (X1, y1, zf[1]), ['+z'], uf)
    for i, (x0, x1) in enumerate(((xa0, xa1), (xb0, xb1))):   # lo spessore intorno ai vetri
        blocco(f'spalle_{i}_sotto', bo, (x0, y0 - 0.001, zf[0]), (x1, y0, zf[1]), ['+y'], ub)
        blocco(f'spalle_{i}_sopra', bo, (x0, y1, zf[0]), (x1, y1 + 0.001, zf[1]), ['-y'], ub)
        blocco(f'spalle_{i}_a', bo, (x0 - 0.001, y0, zf[0]), (x0, y1, zf[1]), ['+x'], ub)
        blocco(f'spalle_{i}_b', bo, (x1, y0, zf[0]), (x1 + 0.001, y1, zf[1]), ['-x'], ub)
    # il muro davanti con la porta
    zd = (Z1, Z1 + T)
    px0, px1 = PORTA['x'] - PORTA['w'] / 2, PORTA['x'] + PORTA['w'] / 2
    blocco('davanti_a', mv, (X0, 0, zd[0]), (px0, H, zd[1]), ['-z'], uv_)
    blocco('davanti_b', mv, (px1, 0, zd[0]), (X1, H, zd[1]), ['-z'], uv_)
    blocco('davanti_sopra', mv, (px0, PORTA['h'], zd[0]), (px1, H, zd[1]), ['-z'], uv_)
    blocco('porta_spalla_a', bo, (px0 - 0.001, 0, zd[0]), (px0, PORTA['h'], zd[1]), ['+x'], ub)
    blocco('porta_spalla_b', bo, (px1, 0, zd[0]), (px1 + 0.001, PORTA['h'], zd[1]), ['-x'], ub)
    blocco('porta_spalla_su', bo, (px0, PORTA['h'], zd[0]), (px1, PORTA['h'] + 0.001, zd[1]), ['-y'], ub)
    # i muri di lato, pavimento e soffitto
    blocco('muro_sx', ms, (X0 - T, 0, Z0), (X0, H, Z1), ['+x'], us)
    blocco('muro_dx', md, (X1, 0, Z0), (X1 + T, H, Z1), ['-x'], ud)
    blocco('pavimento', pa, (X0, -0.01, Z0), (X1, 0, Z1), ['+y'], lambda x, y, z, f: ((x + 6) / L, (5 - z) / D))
    blocco('soffitto', so, (X0, H, Z0), (X1, H + 0.01, Z1), ['-y'], lambda x, y, z, f: ((x + 6) / L, (z + 5) / D))
    # dietro la porta: il corridoio buio (in three c'e' gia' la scatola nera), qui solo per la luce
    # dietro le finestre: niente (il sole entra da li')


# ================================================================== il ferro
def ferro():
    c = G['guscio']
    ac = mat_acciaio('acciaio_sala', (0.05, 0.05, 0.052), 0.4)
    ac2 = mat_acciaio('acciaio_sala_chiaro', (0.085, 0.085, 0.085), 0.5)
    la = mat_acciaio('lamiera_sala', (0.07, 0.072, 0.075), 0.65)
    fe = mat_sporco('ferro_finestre', (0.035, 0.035, 0.038), 0.55, 0.35)
    ch = []
    # ---- i pilastri a H: negli angoli, tra le finestre, ai lati delle finestre, davanti accanto alla porta
    pil = [((X0 + 0.12, Z0 + 0.12), (1, 0, 1)), ((X1 - 0.12, Z0 + 0.12), (-1, 0, 1)), ((X1 - 0.12, Z1 - 0.12), (-1, 0, -1)),
           ((0.0, Z0 + 0.11), (0, 0, 1)), ((-4.6, Z0 + 0.11), (0, 0, 1)), ((4.6, Z0 + 0.11), (0, 0, 1)),
           ((-5.0, Z1 - 0.11), (0, 0, -1))]
    for i, ((x, z), n) in enumerate(pil):
        trave_h(f'pilastro_{i}', c, ac, (x, 0, z), (x, H, z), alt=0.2, lar=0.22, ruota=0.0)
        scatola(f'pilastro_piastra_{i}', c, ac2, (0.36, 0.025, 0.3), (x, 0.0125, z), smusso=0.003)
        for k in range(1, 10):
            ch.append(((x + 0.06, k * 0.42, z + 0.1 * (1 if n[2] >= 0 else -1)), (0, 0, n[2] or 1)))
            ch.append(((x - 0.06, k * 0.42, z + 0.1 * (1 if n[2] >= 0 else -1)), (0, 0, n[2] or 1)))
    # ---- le travi del soffitto (dove c'erano quelle di legno) con le piastre sui muri
    for i, z in enumerate(TRAVI_Z):
        trave_h(f'trave_{i}', c, ac, (X0, H - 0.15, z), (X1, H - 0.15, z), alt=0.3, lar=0.18)
        for s, xw in ((1, X0 + 0.015), (-1, X1 - 0.015)):
            scatola(f'trave_piastra_{i}_{s}', c, ac2, (0.03, 0.5, 0.34), (xw, H - 0.25, z))
            for dy in (-0.15, 0.15):
                for dz in (-0.12, 0.12):
                    ch.append(((xw + s * 0.015, H - 0.25 + dy, z + dz), (s, 0, 0)))
        for k in range(12):   # i chiodi sotto l'ala
            x = X0 + 0.5 + k * (L - 1.0) / 11
            ch.append(((x, H - 0.3, z - 0.05), (0, -1, 0))); ch.append(((x, H - 0.3, z + 0.05), (0, -1, 0)))
    # ---- il corrente in alto, su tutti e quattro i muri, sotto le travi
    yc = 3.6
    scatola('corrente_fondo', c, ac, (L, 0.15, 0.06), (0, yc, Z0 + 0.03))
    scatola('corrente_davanti', c, ac, (L, 0.15, 0.06), (0, yc, Z1 - 0.03))
    scatola('corrente_sx', c, ac, (0.06, 0.15, D), (X0 + 0.03, yc, 0))
    scatola('corrente_dx', c, ac, (0.06, 0.15, D), (X1 - 0.03, yc, 0))
    # ---- la lamiera ondulata in basso (bassa: sopra ci stanno i televisori e le scritte)
    hl = 0.5
    lamiera('lamiera_fondo', c, la, L, hl, (0, 0, Z0 + 0.022), 0, amp=0.014)
    px0, px1 = PORTA['x'] - PORTA['w'] / 2, PORTA['x'] + PORTA['w'] / 2
    lamiera('lamiera_davanti', c, la, L, hl, (0, 0, Z1 - 0.022), math.pi, amp=0.014, salta=(-px1 - 0.05, -px0 + 0.05))
    lamiera('lamiera_dx', c, la, D, hl, (X1 - 0.022, 0, 0), math.pi / 2, amp=0.014)
    lamiera('lamiera_sx', c, la, D, hl, (X0 + 0.022, 0, 0), -math.pi / 2, amp=0.014)
    for nome, dim, pos in (('fondo', (L, 0.04, 0.05), (0, hl, Z0 + 0.03)), ('dx', (0.05, 0.04, D), (X1 - 0.03, hl, 0)),
                           ('sx', (0.05, 0.04, D), (X0 + 0.03, hl, 0)),
                           ('davanti_a', (px0 - X0, 0.04, 0.05), ((X0 + px0) / 2, hl, Z1 - 0.03)),
                           ('davanti_b', (X1 - px1, 0.04, 0.05), ((px1 + X1) / 2, hl, Z1 - 0.03))):
        scatola(f'lamiera_bordo_{nome}', c, ac2, dim, pos)
    # ---- le finestre: telai di ferro (dove stanno i vetri di room.js), davanzale di lamiera
    for wi, w in enumerate(FINESTRE):
        z = Z0 - T / 2 + 0.06
        cx, cy, ww, hh = w['x'], (w['y0'] + w['y1']) / 2, w['w'], w['y1'] - w['y0']
        barre = [(ww, 0.07, cx, w['y0'] + 0.035), (ww, 0.07, cx, w['y1'] - 0.035), (0.07, hh, cx - ww / 2 + 0.035, cy),
                 (0.07, hh, cx + ww / 2 - 0.035, cy), (0.05, hh, cx, cy), (ww, 0.05, cx, cy + hh * 0.08)]
        for k, (bw, bh, x, y) in enumerate(barre):
            scatola(f'telaio_{wi}_{k}', c, fe, (bw, bh, 0.06), (x, y, z))
        scatola(f'davanzale_{wi}', c, ac2, (ww + 0.2, 0.04, 0.32), (cx, w['y0'] - 0.02, Z0 + 0.05), smusso=0.004)
        for s in (-1, 1):   # le squadrette sotto il davanzale
            asta(f'davanzale_squadra_{wi}_{s}', c, ac, (cx + s * ww * 0.4, w['y0'] - 0.3, Z0 + 0.01), (cx + s * ww * 0.4, w['y0'] - 0.04, Z0 + 0.18), 0.012)
    # ---- la porta: un telaio di ferro
    for k, (bw, bh, x, y) in enumerate(((PORTA['w'] + 0.16, 0.08, PORTA['x'], PORTA['h'] + 0.04),
                                        (0.08, PORTA['h'], px0 - 0.04, PORTA['h'] / 2), (0.08, PORTA['h'], px1 + 0.04, PORTA['h'] / 2))):
        scatola(f'porta_telaio_{k}', c, fe, (bw, bh, 0.06), (x, y, Z1 - 0.03))
    # ---- il tubo della corrente sul soffitto, fino alla lampadina (luce.js: perno a 0.3, H, 0.4)
    asta('tubo_luce', c, ac2, (X0 + 0.05, H - 0.06, 0.4), (0.3, H - 0.06, 0.4), 0.018)
    asta('tubo_giu', c, ac2, (X0 + 0.04, H - 0.06, 0.4), (X0 + 0.04, 2.6, 0.4), 0.018)
    scatola('scatola_luce', c, ac2, (0.14, 0.06, 0.14), (0.3, H - 0.05, 0.4), smusso=0.005)
    for k in range(6):
        x = X0 + 0.6 + k * 1.05
        scatola(f'tubo_fascetta_{k}', c, ac, (0.03, 0.05, 0.05), (x, H - 0.04, 0.4))
    # ---- i cavi che pendono tra le travi
    ner = mat_sporco('cavo_nero', (0.015, 0.015, 0.015), 0.5, 0.2)
    cs = G['semplici']   # questi non si cuociono: nel sito hanno un colore pieno
    cavo('cavo_0', cs, ner, [(-4.2, H - 0.3, TRAVI_Z[0]), (-3.4, H - 0.75, -2.2), (-2.6, H - 0.3, TRAVI_Z[1])], 0.012)
    cavo('cavo_1', cs, ner, [(3.4, H - 0.3, TRAVI_Z[2]), (3.9, H - 0.9, 2.6), (4.4, H - 0.3, TRAVI_Z[3])], 0.01)
    cavo('cavo_2', cs, ner, [(-1.5, H - 0.3, TRAVI_Z[1]), (-1.2, H - 0.55, 0.2), (-0.9, H - 0.3, TRAVI_Z[2])], 0.009)
    chiodi('chiodi_sala', cs, ac2, ch, r=0.016)
    # ---- il buco nel soffitto (room.js: i listelli che pendono) e i calcinacci
    hx, hz = X0 + L * 0.72, Z0 + D * 0.3
    buio = materiale('buio_soffitto', (0.01, 0.008, 0.007), 1.0)
    bm = bmesh.new(); r = R
    pts = []
    for k in range(14):
        a = k / 14 * 2 * math.pi; rr = 0.55 + r.random() * 0.25
        pts.append(bm.verts.new(P(hx + math.cos(a) * rr * 1.1, H - 0.004, hz + math.sin(a) * rr)))
    bm.faces.new(pts[::-1])
    _bm_ob('buco_soffitto', bm, buio, c, (0, 0, 0), (0, 0, 0))
    leg = mat_legno('listelli', (0.12, 0.08, 0.05), (0.2, 0.14, 0.09))
    for i in range(5):
        scatola(f'listello_{i}', c, leg, (0.9 - i * 0.1, 0.012, 0.035), (hx + (i - 2) * 0.12, H - 0.15 - i * 0.08, hz + (i % 2) * 0.2),
                rot=(0.2 * i, 0.4 * i, 0.5 + i * 0.25))
    cal = materiale('calcinacci', (0.075, 0.068, 0.06), 1.0)
    bm = bmesh.new()
    for i in range(55):
        s = r.random()
        if s < 0.25:
            x, z = X0 + 0.12 + r.random() * 0.6, (r.random() - 0.5) * D * 0.95
        elif s < 0.5:
            x, z = X1 - 0.12 - r.random() * 0.6, (r.random() - 0.5) * D * 0.95
        elif s < 0.72:
            x, z = (r.random() - 0.5) * L * 0.95, Z0 + 0.12 + r.random() * 0.5
        else:
            x, z = hx + (r.random() - 0.5) * 1.3, hz + (r.random() - 0.5) * 1.3
        g = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.015 + r.random() * 0.04)
        bmesh.ops.scale(bm, vec=(1 + r.random(), 1 + r.random(), 0.5), verts=g['verts'])
        bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Euler((0, 0, r.random() * 6)).to_matrix(), verts=g['verts'])
        bmesh.ops.translate(bm, vec=P(x, 0.01, z), verts=g['verts'])
    _bm_ob('calcinacci', bm, cal, cs, (0, 0, 0), (0, 0, 0))


# ================================================================== le luci (come luce.js e sala.js)
def luci():
    c = G['luci']; sc = bpy.context.scene
    w = bpy.data.worlds.new('mondo'); sc.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    bg = w.node_tree.nodes.get('Background')
    bg.inputs['Color'].default_value = (*[x * 0.35 for x in lin(0x5a1a1a)], 1); bg.inputs['Strength'].default_value = 0.25
    w.light_settings.distance = 0.6   # l'occlusione: solo negli angoli

    def punto(nome, pos, hexc, potenza, r=0.05):
        l = bpy.data.lights.new(nome, 'POINT'); l.energy = potenza; l.color = lin(hexc); l.shadow_soft_size = r
        o = bpy.data.objects.new(nome, l); c.objects.link(o); o.location = P(*pos)
    # il sole affondato, rosso, dalle finestre
    l = bpy.data.lights.new('sole', 'SUN'); l.energy = 2.8; l.color = lin(0xff3a1a); l.angle = math.radians(1.5)
    o = bpy.data.objects.new('sole', l); c.objects.link(o)
    o.rotation_euler = guarda(P(*SOLE_DA), P(0, 0, 1.5))
    # la lampadina appesa (luce.js): 30 in three
    punto('lampadina', (0.3, H - 1.25, 0.4), 0xffcf8a, 300, 0.04)
    # sala.js: la luce rossa dietro al bancone, l'insegna, i riflessi blu dei televisori, il faro sul concetto
    punto('rim', (0.3, 1.9, -2.6), 0xff3a1c, 20)
    punto('insegna', (0, 2.95, -1.0), 0xff2a1a, 15)
    punto('tv_sx', (-4.4, 1.2, -0.3), 0x9fb4ff, 9)
    punto('tv_dx', (5.0, 1.0, -3.6), 0x9fb4ff, 6)
    punto('cabinato', (4.6, 1.5, 3.8), 0xffe0c0, 4)
    l = bpy.data.lights.new('faro', 'SPOT'); l.energy = 110; l.color = lin(0xfff0d0); l.spot_size = 1.9; l.spot_blend = 0.6
    o = bpy.data.objects.new('faro', l); c.objects.link(o); o.location = P(0.4, 0.06, 3.8); o.rotation_euler = guarda(P(0.4, 0.06, 3.8), P(0.35, 2.0, 5))


def anteprima(a, camere=None):
    camere = camere or CAMERE
    sc = bpy.context.scene
    tipo = gpu(sc)
    sc.cycles.samples = a.campioni; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = 0.6
    sc.render.resolution_x = a.larghezza; sc.render.resolution_y = round(a.larghezza * 3 / 4)
    cam = bpy.data.cameras.new('cam'); co = bpy.data.objects.new('cam', cam); G['luci'].objects.link(co); sc.camera = co
    radice, est = os.path.splitext(os.path.abspath(a.anteprima))
    nomi = a.camera.split(',')
    for nome in nomi:
        da, verso, mm = camere[nome]
        co.location = P(*da); co.rotation_euler = guarda(P(*da), P(*verso)); cam.lens = mm
        sc.render.filepath = radice + ('-' + nome if len(nomi) > 1 else '') + est
        bpy.ops.render.render(write_still=True)
        print('RENDER', tipo, sc.render.filepath, flush=True)


# ================================================================== la cottura
def _scrivi(px, lato, p, qualita=84):
    """Scrive pixel gia' codificati (0..1, RGBA float) cosi' come sono: nessuna gestione del colore."""
    im = bpy.data.images.new(os.path.basename(p), lato, lato, alpha=False, float_buffer=False)
    im.colorspace_settings.name = 'Non-Color'
    im.pixels.foreach_set(px.ravel())
    im.filepath_raw = p; im.file_format = 'WEBP'
    sc = bpy.context.scene; s = sc.render.image_settings
    s.file_format = 'WEBP'; s.quality = qualita; s.color_mode = 'RGB'; s.color_management = 'OVERRIDE'
    s.view_settings.view_transform = 'Standard'; s.view_settings.exposure = 0; s.display_settings.display_device = 'sRGB'
    try:
        s.linear_colorspace_settings.name = 'Non-Color'
    except Exception:
        pass
    try:
        im.save(filepath=p, quality=qualita)
    except TypeError:
        im.save()
    print('SALVATA', p, os.path.getsize(p), flush=True)
    return im


def _srgb(a):
    import numpy as np
    a = np.clip(a, 0, 1)
    return np.where(a <= 0.0031308, a * 12.92, 1.055 * np.power(a, 1 / 2.4) - 0.055)


def esporta(cartella, lato, campioni, nome='sala', pesi=None, lato_luce=2048):
    """pesi(nome_materiale) -> quanto spazio nell'atlante (1 = muri)."""
    import numpy as np, time
    sys.modules.pop('cuoci', None)
    import cuoci
    os.makedirs(cartella, exist_ok=True)
    sc = bpy.context.scene
    print('COTTURA SU', gpu(sc), flush=True)
    sc.cycles.max_bounces = 6
    obs = cuoci._converti(list(G['guscio'].objects))
    for o in obs:   # tutti con lo stesso strato 'tex' (le curve convertite non l'hanno)
        if 'tex' not in o.data.uv_layers:
            while o.data.uv_layers:
                o.data.uv_layers.remove(o.data.uv_layers[0])
            o.data.uv_layers.new(name='tex')
    # le operazioni sulle UV guardano le proporzioni dell'immagine attiva del materiale (le carte da
    # parati sono larghe e basse): un'immagine quadrata attiva, se no i muri escono a strisce
    quadro = bpy.data.images.new('quadro', 64, 64)
    for m in {s.material for o in obs for s in o.material_slots if s.material}:
        nt = m.node_tree
        n = nt.nodes.get('COTTURA') or nt.nodes.new('ShaderNodeTexImage')
        n.name = 'COTTURA'; n.image = quadro; nt.nodes.active = n
    # le UV della luce: oggetto per oggetto (insieme, le pieghe della lamiera storcono la proiezione
    # dei muri), poi si pareggia la scala delle isole e si impacca tutto in un atlante
    for o in obs:
        lu = o.data.uv_layers.new(name='luce'); o.data.uv_layers.active = lu
        cuoci._sel([o])
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        if o.name.startswith('lamiera_') and 'bordo' not in o.name:
            bpy.ops.object.mode_set(mode='OBJECT')   # la lamiera: un'isola sola, distesa (x lungo il muro, z in alto)
            lu = o.data.uv_layers['luce']
            for poly in o.data.polygons:
                for li in poly.loop_indices:
                    co = o.data.vertices[o.data.loops[li].vertex_index].co
                    lu.data[li].uv = (co.x, co.z)
        else:
            bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0, area_weight=0.0, scale_to_bounds=False, correct_aspect=False)
            bpy.ops.object.mode_set(mode='OBJECT')
        # la scala: i muri, il pavimento e il soffitto hanno piu' pixel per metro del ferro
        lu = o.data.uv_layers['luce']   # (dopo la modifica il vecchio riferimento non vale piu')
        a3 = auv = 0.0
        for poly in o.data.polygons:
            a3 += poly.area
            us = [lu.data[li].uv for li in poly.loop_indices]
            for i in range(1, len(us) - 1):
                auv += abs((us[i] - us[0]).cross(us[i + 1] - us[0])) / 2
        mn = o.material_slots[0].material.name if o.material_slots and o.material_slots[0].material else ''
        peso = pesi(mn) if pesi else 1.0 if mn.startswith(('muro_', 'pavimento', 'soffitto')) else 0.45 if mn.startswith('lamiera') else 0.55
        k = math.sqrt(a3 / auv) * peso if auv > 0 else 1.0
        for d in lu.data:
            d.uv = (d.uv.x * k, d.uv.y * k)
    g = cuoci._unisci(obs, nome)
    print('FACCE', len(g.data.polygons), flush=True)
    me = g.data
    luce = me.uv_layers['luce']; me.uv_layers.active = luce; luce.active_render = True
    cuoci._sel([g])
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(rotate=True, margin=0.003)
    bpy.ops.object.mode_set(mode='OBJECT')
    uv = me.uv_layers['luce'].data
    for p in me.polygons:
        if p.area > 40:
            us = [uv[l].uv for l in p.loop_indices]
            print('UV', g.material_slots[p.material_index].material.name, round(p.area, 1),
                  round(max(u.x for u in us) - min(u.x for u in us), 4), round(max(u.y for u in us) - min(u.y for u in us), 4), flush=True)
    mats = {s.material for s in g.material_slots if s.material}

    def cuoci_in(nome, lt, tipo, filtro, camp):
        t0 = time.time()
        img = bpy.data.images.new(nome, lt, lt, alpha=False, float_buffer=True)
        img.colorspace_settings.name = 'Linear Rec.709'
        for m in mats:
            nt = m.node_tree
            n = nt.nodes.get('COTTURA') or nt.nodes.new('ShaderNodeTexImage')
            n.name = 'COTTURA'; n.image = img; nt.nodes.active = n
        cuoci._sel([g]); sc.cycles.samples = camp
        kw = dict(type=tipo, margin=12, use_clear=True)
        if filtro:
            kw['pass_filter'] = filtro
        bpy.ops.object.bake(**kw)
        px = np.empty(lt * lt * 4, dtype=np.float32); img.pixels.foreach_get(px)
        print('COTTA', nome, '%.0fs' % (time.time() - t0), flush=True)
        return img, px.reshape(lt, lt, 4)

    # il colore, e l'occlusione (a meta' lato, poi allargata)
    _, col = cuoci_in('colore', lato, 'DIFFUSE', {'COLOR'}, 4)
    _, ao = cuoci_in('ao', lato // 2, 'AO', None, 64)
    aol = np.repeat(np.repeat(ao[:, :, 0], 2, 0), 2, 1)
    col[:, :, :3] *= (0.45 + 0.55 * aol)[:, :, None]
    out = col.copy(); out[:, :, :3] = _srgb(col[:, :, :3]); out[:, :, 3] = 1
    p = os.path.join(cartella, nome + '-colore.webp')
    im = _scrivi(out, lato, p)
    m2 = out.reshape(lato // 2, 2, lato // 2, 2, 4).mean(axis=(1, 3))
    _scrivi(m2, lato // 2, os.path.join(cartella, nome + '-colore-2k.webp'), 82)
    # la luce che rimbalza (sole rosso + lampadina): per la lightMap
    lt = lato_luce
    img, lu = cuoci_in('luce', lt, 'DIFFUSE', {'INDIRECT'}, campioni)
    cuoci._pulisci(img)
    px = np.empty(lt * lt * 4, dtype=np.float32); img.pixels.foreach_get(px); lu = px.reshape(lt, lt, 4)
    picco = float(np.percentile(lu[:, :, :3].max(axis=2), 99.7)) or 1.0
    guad = 0.92 / picco
    out = lu.copy(); out[:, :, :3] = _srgb(lu[:, :, :3] * guad); out[:, :, 3] = 1
    _scrivi(out, lt, os.path.join(cartella, nome + '-luce.webp'), 80)
    print('GUADAGNO LUCE', guad, 'picco', picco, flush=True)
    # l'esportazione: la mesh con le normali e la sola UV 'luce'
    me.uv_layers.remove(me.uv_layers['tex'])
    g['luce_guadagno'] = guad
    semplici = cuoci._converti(list(G['semplici'].objects))
    for o in semplici:
        while o.data.uv_layers:
            o.data.uv_layers.remove(o.data.uv_layers[0])
    for o in list(bpy.data.objects):
        if o != g and o not in semplici:
            bpy.data.objects.remove(o)
    cuoci._sel([g] + semplici, g)
    p = os.path.join(cartella, nome + '.glb')
    bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_apply=True,
                              export_materials='NONE', export_normals=True, export_texcoords=True, export_extras=True,
                              export_yup=True, export_lights=False, export_cameras=False,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
                              export_draco_position_quantization=14, export_draco_texcoord_quantization=14,
                              export_draco_normal_quantization=10)
    print('ESPORTATO', p, os.path.getsize(p), flush=True)


def costruisci():
    azzera()
    for k in ('guscio', 'semplici', 'luci'):
        G[k] = collezione(k.upper())
    guscio()
    ferro()
    luci()
    print('OGGETTI', len(bpy.data.objects), flush=True)


if __name__ == '__main__':
    a = args()
    costruisci()
    if a.salva:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(a.salva))
    if a.anteprima:
        anteprima(a)
    if a.esporta:
        esporta(os.path.abspath(a.esporta), a.lato, a.campioni)
