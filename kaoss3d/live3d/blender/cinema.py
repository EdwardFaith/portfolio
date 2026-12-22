"""IL CINEMA (Visual & AI, kaoss3d/cinema.js) — il guscio sfondato rifatto in Blender, col ferro.

Le misure sono quelle di cinema.js (14 x 18, alto 7). I muri sono gli stessi, con la carta rosso scuro
(kaoss3d/tex/desktop/cinema-*.webp) e gli stessi buchi frastagliati: la forma esce dallo stesso
generatore di numeri di cinema.js (rng(501)), cosi' i buchi combaciano coi calcinacci, i ragni e le
scritte. La moquette e il soffitto sono le stesse immagini, ripetute come prima. Il palco e la cornice
dello schermo pure.
Sopra, il ferro dell'hangar: quattro capriate reticolari sotto il soffitto, i pilastri a H che le
reggono dove il muro e' intero (sopra i buchi la capriata poggia su una mensola chiodata), la lamiera
ondulata in basso.

Come la sala: la luce vera resta in three (le candele tremano, le lampade sfarfallano, le lampadine
oscillano); da qui arrivano il colore (con l'occlusione) e la luce che rimbalza.

  blender --background --factory-startup --python cinema.py -- [--anteprima F.png --camera a,b] [--esporta CARTELLA]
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

G = sala.G
X0, X1, Z0, Z1, H, T = -7.0, 7.0, -9.0, 9.0, 7.0, 0.28
LX, LZ = X1 - X0, Z1 - Z0
SW, SH, SY = 9.0, 4.3, 3.75                 # lo schermo
PORTA_X = -5.0                              # la porta, sul muro in fondo (z = Z1)
CAPRIATE = (-6.5, -2.0, 2.6, 7.4)           # le capriate del soffitto (z)
PILASTRI = {-1: (-6.5, 2.6, 7.4), 1: (-6.5, 2.6, 7.4)}   # dove il muro e' intero; a z = -2 ci sono i buchi: mensole
HC, YC = 1.0, H - 0.12                      # la capriata: alta 1, il corrente di sopra appena sotto il soffitto

CAMERE = {
    'porta': ((-4.6, 1.6, 7.6), (0.0, 2.6, -9.0), 18),
    'palco': ((0.0, 1.6, 1.0), (0.0, 3.2, -9.0), 20),
    'buchi': ((3.0, 1.6, 0.5), (-7.0, 3.0, 0.0), 16),
    'soffitto': ((0.0, 1.5, 7.0), (0.0, 7.0, -4.0), 14),
}


# ================================================================== i buchi: lo stesso rng di stanza/tex.js
def rng(seed):
    st = [(seed & 0xFFFFFFFF) or 1]

    def imul(a, b):
        return (a * b) & 0xFFFFFFFF

    def r():
        a = (st[0] + 0x6D2B79F5) & 0xFFFFFFFF; st[0] = a
        t = imul(a ^ (a >> 15), 1 | a)
        t = ((t + imul(t ^ (t >> 7), 61 | t)) & 0xFFFFFFFF) ^ t
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296
    return r


def buco(r, cx, cy, rx, ry):
    n, pts = 22, []
    for i in range(n + 1):
        a = -i / n * math.pi * 2; k = 0.62 + r() * 0.45
        pts.append((cx + math.cos(a) * rx * k, cy + math.sin(a) * ry * k))
    return pts


RB = rng(501)
BUCHI = {   # come cinema.js, nello stesso ordine
    'sx': [buco(RB, 4.2, 2.6, 1.5, 1.7), buco(RB, 12.6, 3.4, 1.9, 1.5)],
    'dx': [buco(RB, 7.5, 2.9, 2.2, 1.9)],
    'fondo': [buco(RB, 11.2, 5.3, 1.1, 0.8)],
}


def M(nome, file, rilievo=None, forza=0.35, tinta=None):
    return mat_img(nome, f'cinema-{file}.webp', f'cinema-{rilievo}.webp' if rilievo is not None else None, forza, tinta)


def muro(nome, mat, L, buchi, tile, mondo):
    """Il muro con i buchi: la faccia verso la stanza (riempita attorno ai buchi) e le spalle dei buchi.
    mondo(x, y, d) -> punto in three (x lungo il muro come in cinema.js, d: dentro lo spessore, verso fuori)."""
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('tex')
    giri = [[(0, 0), (L, 0), (L, H), (0, H)]] + [b for b in buchi]
    vs_giri, ed = [], []
    for g in giri:
        vs = [bm.verts.new(P(*mondo(x, y, 0))) for x, y in g]
        vs_giri.append(vs)
        for i in range(len(vs)):
            ed.append(bm.edges.new((vs[i], vs[(i + 1) % len(vs)])))
    bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=ed)
    c = P(*mondo(L / 2, H / 2, 0)); fuori = P(*mondo(L / 2, H / 2, 1)) - c
    xy = {}
    for g, vs in zip(giri, vs_giri):
        for (x, y), v in zip(g, vs):
            xy[v] = (x, y, 0)
    for f in bm.faces:
        f.normal_update()
        if f.normal.dot(fuori) > 0:
            f.normal_flip()
    # le spalle dei buchi: verso fuori, nello spessore
    for g, vs in zip(giri[1:], vs_giri[1:]):
        dietro = []
        for (x, y) in g:
            v = bm.verts.new(P(*mondo(x, y, T))); xy[v] = (x, y, T); dietro.append(v)
        n = len(vs)
        for i in range(n):
            j = (i + 1) % n
            f = bm.faces.new((vs[i], vs[j], dietro[j], dietro[i]))
            f.normal_update()
            cx = sum(p[0] for p in g) / n; cy = sum(p[1] for p in g) / n
            centro = P(*mondo(cx, cy, T / 2))
            if f.normal.dot(centro - f.calc_center_median()) < 0:   # verso il centro del buco
                f.normal_flip()
    for f in bm.faces:
        for lp in f.loops:
            x, y, d = xy[lp.vert]
            lp[uvl].uv = ((x + d) / tile, y / H)
    return _bm_ob(nome, bm, mat, G['guscio'], (0, 0, 0), (0, 0, 0))


# ================================================================== i muri, la moquette, il soffitto
def guscio():
    ms = M('muro_sx', 3, 7); md = M('muro_dx', 11, 15); mf = M('muro_fondo', 19, 23); mv = M('muro_fronte', 27, 31)
    # come cinema.js: ExtrudeGeometry ruotata (sinistra pi/2 in X0 - T, destra -pi/2 in X1 + T, fondo pi in Z1 + T)
    muro('muro_sx', ms, LZ, BUCHI['sx'], 9, lambda x, y, d: (X0 - d, y, Z1 - x))
    muro('muro_dx', md, LZ, BUCHI['dx'], 9, lambda x, y, d: (X1 + d, y, Z0 + x))
    muro('muro_fondo', mf, LX, BUCHI['fondo'], 7, lambda x, y, d: (X1 - x, y, Z1 + d))
    blocco('muro_fronte', mv, (X0, 0, Z0 - 0.2), (X1, H, Z0), ['+z'], lambda x, y, z, f: ((x - X0) / 7, y / H))
    mq = M('moquette', 32)
    blocco('pavimento', mq, (X0, -0.01, Z0), (X1, 0, Z1), ['+y'], lambda x, y, z, f: ((x - X0) / 3, (Z1 - z) / 3))
    so = M('soffitto', 33, 34, 0.25, tinta=tuple(lin(0x6a5a58)))
    blocco('soffitto', so, (X0, H, Z0), (X1, H + 0.01, Z1), ['-y'], lambda x, y, z, f: ((x - X0) / LX * 2, (z - Z0) / LZ * 2))


# ================================================================== il palco, la cornice dello schermo
def palco():
    c = G['guscio']
    legno = mat_legno('legno_palco', (0.018, 0.008, 0.004), (0.04, 0.02, 0.01))
    nero = mat_sporco('cornice', lin(0x050303), 0.8, 0.2)
    scatola('palco', c, legno, (LX - 0.4, 0.7, 2.3), (0, 0.35, Z0 + 1.15))
    scatola('palco_bordo', c, nero, (LX - 0.38, 0.06, 0.06), (0, 0.67, Z0 + 2.31))
    scatola('cornice', c, nero, (SW + 0.3, SH + 0.3, 0.05), (0, SY, Z0 + 0.02))


# ================================================================== il ferro dell'hangar
def ferro():
    c = G['guscio']; cs = G['semplici']
    ac = mat_acciaio('acciaio_cinema', (0.04, 0.035, 0.035), 0.5)
    ac2 = mat_acciaio('acciaio_cinema_chiaro', (0.07, 0.065, 0.065), 0.55)
    la = mat_acciaio('lamiera_cinema', (0.05, 0.045, 0.045), 0.7)
    ch = []
    yb = YC - HC   # il corrente di sotto
    for i, z in enumerate(CAPRIATE):
        # i due correnti e il reticolo a zig-zag
        trave_h(f'capriata_{i}_su', c, ac, (X0, YC, z), (X1, YC, z), alt=0.2, lar=0.16, sp=0.02)
        trave_h(f'capriata_{i}_giu', c, ac, (X0 + 0.3, yb, z), (X1 - 0.3, yb, z), alt=0.16, lar=0.16, sp=0.02)
        n = 12
        for k in range(n + 1):
            x = X0 + 0.3 + (LX - 0.6) * k / n
            asta(f'capriata_{i}_ritto_{k}', c, ac2, (x, yb + 0.08, z), (x, YC - 0.1, z), 0.025)
            if k < n:
                x2 = X0 + 0.3 + (LX - 0.6) * (k + 1) / n
                a, b = ((x, yb + 0.08), (x2, YC - 0.1)) if k % 2 == 0 else ((x, YC - 0.1), (x2, yb + 0.08))
                asta(f'capriata_{i}_diag_{k}', c, ac2, (a[0], a[1], z), (b[0], b[1], z), 0.022)
            scatola(f'capriata_{i}_nodo_{k}', c, ac2, (0.2, 0.16, 0.012), (x, yb, z + 0.09))
            for dx in (-0.06, 0.06):
                ch.append(((x + dx, yb, z + 0.096), (0, 0, 1)))
        # ai muri: il pilastro, o la mensola chiodata sopra il buco
        for s, xw in ((-1, X0), (1, X1)):
            xp = xw - s * 0.18
            if z in PILASTRI[s]:
                trave_h(f'pilastro_{i}_{s}', c, ac, (xp, 0, z), (xp, YC, z), alt=0.34, lar=0.3, sp=0.03, ruota=math.pi / 2)
                scatola(f'pilastro_{i}_{s}_piastra', c, ac2, (0.5, 0.03, 0.55), (xp, 0.015, z))
                for k in range(1, 22):
                    for dz in (-0.1, 0.1):
                        ch.append(((xp - s * 0.17, k * 0.29, z + dz), (-s, 0, 0)))
            else:
                scatola(f'mensola_{i}_{s}', c, ac2, (0.04, 1.4, 0.5), (xw - s * 0.02, YC - 0.6, z))
                asta(f'mensola_{i}_{s}_puntone', c, ac, (xw - s * 0.03, YC - 1.25, z), (xw - s * 0.7, yb, z), 0.04)
                for dy in (-0.5, -0.1, 0.3):
                    for dz in (-0.17, 0.17):
                        ch.append(((xw - s * 0.04, YC - 0.6 + dy, z + dz), (-s, 0, 0)))
    # ---- la lamiera ondulata in basso (sotto tutti i buchi), non dietro il palco ne' sulla porta
    hl, amp, passo, o = 0.7, 0.025, 0.16, 0.04
    pd = 0.62
    zl = Z0 + 2.3
    lamiera('lamiera_sx', c, la, Z1 - zl, hl, (X0 + o, 0, (Z1 + zl) / 2), -math.pi / 2, passo=passo, amp=amp)
    lamiera('lamiera_dx', c, la, Z1 - zl, hl, (X1 - o, 0, (Z1 + zl) / 2), math.pi / 2, passo=passo, amp=amp)
    lamiera('lamiera_fondo', c, la, LX, hl, (0, 0, Z1 - o), math.pi, passo=passo, amp=amp, salta=(-PORTA_X - pd, -PORTA_X + pd))
    for nome, dim, pos in (('sx', (0.07, 0.05, Z1 - zl), (X0 + 0.035, hl, (Z1 + zl) / 2)),
                           ('dx', (0.07, 0.05, Z1 - zl), (X1 - 0.035, hl, (Z1 + zl) / 2)),
                           ('fondo_a', (PORTA_X - pd - X0, 0.05, 0.07), ((X0 + PORTA_X - pd) / 2, hl, Z1 - 0.035)),
                           ('fondo_b', (X1 - PORTA_X - pd, 0.05, 0.07), ((PORTA_X + pd + X1) / 2, hl, Z1 - 0.035))):
        scatola(f'lamiera_bordo_{nome}', c, ac2, dim, pos)
    chiodi('chiodi_cinema', cs, ac2, ch, r=0.022)


# ================================================================== le luci (come cinema.js: candele, lampade, il rosso dai buchi)
def luci():
    c = G['luci']; sc = bpy.context.scene
    w = bpy.data.worlds.new('mondo'); sc.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    bg = w.node_tree.nodes.get('Background')   # HemisphereLight 0x5a2a3a
    bg.inputs['Color'].default_value = (*lin(0x5a2a3a), 1); bg.inputs['Strength'].default_value = 0.05
    w.light_settings.distance = 1.5

    def punto(nome, pos, hexc, potenza, r=0.1):
        l = bpy.data.lights.new(nome, 'POINT'); l.energy = potenza; l.color = lin(hexc); l.shadow_soft_size = r
        o = bpy.data.objects.new(nome, l); c.objects.link(o); o.location = P(*pos)
    # le candele (le quattro con la luce vera piu' forti, le altre appena)
    for x in (-5, -2.6, 2.6, 5):
        punto(f'candele_palco_{x}', (x, 1.2, Z0 + 2.15), 0xff9a40, 30 if abs(x) < 3 else 8)
    punto('candele_terra', (0, 0.5, Z0 + 3.4), 0xff9a40, 30)
    for i, z in enumerate((Z0 + 6.9, Z0 + 10.3, Z0 + 13.7)):
        punto(f'candele_corridoio_{i}', (0.55 if i % 2 else -0.55, 0.5, z), 0xff9a40, 30 if i == 1 else 8)
    # le appliques (due accese davvero) e le lampadine appese
    for i, (x, z, s) in enumerate(((X0, -5.5, 1), (X0, 0.5, 1), (X1, -5.5, -1), (X1, 4.5, -1), (X0, 7.0, 1))):
        punto(f'applique_{i}', (x + s * 0.42, 3.35, z), 0xffa858, 28 if i in (0, 2) else 6)
    for i, (x, z) in enumerate(((-2.5, -1.0), (2.5, 3.5), (0.0, 6.5))):
        punto(f'lampadina_{i}', (x, H - 1.6 - i * 0.4 - 0.15, z), 0xffb060, 40 if i < 2 else 8)
    # la notte rossa che entra dai buchi, lo schermo
    punto('rosso_sx', (X0 - 2.5, 3.2, Z1 - 8.4), 0xff2a12, 260, 1.0)
    punto('rosso_dx', (X1 + 2.5, 3.0, Z0 + 7.5), 0xff2a12, 260, 1.0)
    l = bpy.data.lights.new('schermo', 'AREA'); l.energy = 60; l.color = lin(0x9fb0ff); l.shape = 'RECTANGLE'; l.size = SW; l.size_y = SH
    o = bpy.data.objects.new('schermo', l); c.objects.link(o); o.location = P(0, SY, Z0 + 0.15); o.rotation_euler = guarda(P(0, SY, Z0 + 0.15), P(0, SY, 0))


def costruisci():
    azzera()
    for k in ('guscio', 'semplici', 'luci'):
        G[k] = collezione(k.upper())
    guscio()
    palco()
    ferro()
    luci()
    print('OGGETTI', len(bpy.data.objects), flush=True)


def pesi(mn):
    if mn.startswith(('muro_', 'moquette', 'soffitto')):
        return 1.0
    if mn.startswith(('legno', 'cornice')):
        return 0.8
    if mn.startswith('lamiera'):
        return 0.4
    return 0.45


if __name__ == '__main__':
    a = args()
    costruisci()
    if a.salva:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(a.salva))
    if a.anteprima:
        sala.anteprima(a, CAMERE)
    if a.esporta:
        bpy.context.scene.cycles.use_adaptive_sampling = False   # la sala e' buia: tutti i campioni, se no la luce cotta e' granulosa
        sala.esporta(os.path.abspath(a.esporta), a.lato, a.campioni, 'cinema', pesi, 1024)
