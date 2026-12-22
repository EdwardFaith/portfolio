"""LA MOSTRA DEVASTATA (Illustrazioni, kaoss3d/mostra.js) — le tre sale rifatte in Blender, col ferro.

Le misure sono quelle di mostra.js: l'ingresso (8 x 6), la sala della carta (12 x 12, il soffitto crollato),
la sala dell'inchiostro (12 x 12, la finestra alta sfondata); alte 4,2. I muri, il marmo, il controsoffitto,
il legno e lo stucco sono le stesse immagini del sito (kaoss3d/tex/desktop/mostra-*.webp), messe come prima
(proiettate dal mondo, una ripetizione ogni 3 metri). Il buco nel soffitto e la finestra rotta hanno la
stessa forma: escono dallo stesso generatore di numeri di mostra.js (rng(8800)).
Sopra, il ferro dell'hangar: quattro portali d'acciaio (due pilastri a H e una trave chiodata sotto il
soffitto) che tengono su le sale dopo il disastro.

Come le altre stanze: la luce vera resta in three (la luce dal buco, la finestra, i faretti che saltano);
da qui arrivano il colore (con l'occlusione) e la luce che rimbalza.

  blender --background --factory-startup --python mostra.py -- [--anteprima F.png --camera a,b] [--esporta CARTELLA]
"""
import bpy, bmesh, sys, os, math
QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
sys.modules.pop('attrezzi', None); sys.modules.pop('sala', None)
from attrezzi import *
from attrezzi import _bm_ob
from stanza import mat_acciaio, trave_h, chiodi
import sala
from sala import mat_img, lin, args
from mathutils import Vector, Matrix, Euler

G = sala.G
HS = 4.2
PORTA = dict(w=2.6, y0=0.0, y1=3.0)
BUCO = dict(x=0.4, z=-12.0, R=2.5)
PORTALI = (-7.4, -16.6, -19.2, -28.6)   # dove i quadri lasciano spazio

CAMERE = {
    'ingresso': ((0.0, 1.6, -1.3), (0.0, 1.9, -10.0), 18),
    'carta': ((4.0, 1.6, -7.0), (-2.0, 1.5, -15.0), 18),
    'inchiostro': ((-4.0, 1.6, -19.0), (4.0, 2.0, -28.0), 18),
    'buco': ((0.0, 1.4, -7.0), (0.4, 4.2, -12.0), 16),
}


# ================================================================== lo stesso rng di stanza/tex.js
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


R = rng(8800)
# in mostra.js il primo a usare r() e' la finestra rotta (l'undicesima parete), poi il buco del soffitto
FIN = dict(w=2.4, y0=2.3, y1=3.8)
FINESTRA = []
for i in range(19):
    a = -i / 18 * math.pi * 2; k = 1 + (R() - 0.5) * 0.45
    FINESTRA.append((6.0 + math.cos(a) * FIN['w'] / 2 * k, (FIN['y0'] + FIN['y1']) / 2 + math.sin(a) * (FIN['y1'] - FIN['y0']) / 2 * k))
BUCO_PTS = []
for i in range(23):
    a = -i / 22 * math.pi * 2; rr = BUCO['R'] * (1 + (R() - 0.5) * 0.35)
    BUCO_PTS.append((BUCO['x'] + math.cos(a) * rr * 1.2, BUCO['z'] + math.sin(a) * rr))


def M(nome, n, rilievo=None, forza=0.3, tinta=None):
    return mat_img(nome, f'mostra-{n}.webp', f'mostra-{rilievo}.webp' if rilievo is not None else None, forza, tinta)


def uv_mondo(bm, s):
    """Come uvMondo di mostra.js: la faccia prende le coordinate del mondo secondo dove guarda."""
    uvl = bm.loops.layers.uv.get('tex') or bm.loops.layers.uv.new('tex')
    for f in bm.faces:
        f.normal_update(); n = f.normal   # in Blender: (x, -z, y)
        nx, ny, nz = abs(n.x), abs(n.z), abs(n.y)
        for lp in f.loops:
            x, y, z = lp.vert.co.x, lp.vert.co.z, -lp.vert.co.y
            if ny > nx and ny > nz:
                lp[uvl].uv = (x * s, z * s)
            elif nx > nz:
                lp[uvl].uv = (z * s, y * s)
            else:
                lp[uvl].uv = (x * s, y * s)


def faccia(bm, pts, verso):
    """Un poligono (punti in three) girato verso `verso` (vettore in three)."""
    vs = [bm.verts.new(P(*p)) for p in pts]
    f = bm.faces.new(vs); f.normal_update()
    if f.normal.dot(P(*verso)) < 0:
        f.normal_flip()
    return f


# ================================================================== le pareti, coi vani
def parete(nome, mat, x0, z0, x1, z1, fori=(), dentro=()):
    L = math.hypot(x1 - x0, z1 - z0); ux, uz = (x1 - x0) / L, (z1 - z0) / L
    nx, nz = -uz, ux
    W = lambda s, y, d: (x0 + ux * s + nx * d, y, z0 + uz * s + nz * d)
    bm = bmesh.new(); D = 0.15
    cx0, cz0 = (x0 + x1) / 2, (z0 + z1) / 2
    # solo i lati che guardano una sala (il fuori dei muri di perimetro non si vede mai: niente spazio nell'atlante)
    lati = [d for d in (-D, D) if any((px - cx0) * nx * d + (pz - cz0) * nz * d > 0 for px, pz in dentro)] or [-D, D]
    porte = [f for f in fori if not f.get('rotto') and f['y0'] < 0.2]
    rotti = [f for f in fori if f.get('rotto')]
    if rotti:   # la finestra rotta: le due facce riempite attorno al buco, poi le spalle
        g = list(rotti[0]['pts'])
        for d in lati:
            ed = []
            giri = [[(0, 0), (L, 0), (L, HS), (0, HS)], g]
            for gi in giri:
                vs = [bm.verts.new(P(*W(s, y, d))) for s, y in gi]
                for i in range(len(vs)):
                    ed.append(bm.edges.new((vs[i], vs[(i + 1) % len(vs)])))
            nuove = bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=ed)['geom']
            for f in [e for e in nuove if isinstance(e, bmesh.types.BMFace)]:
                f.normal_update()
                if f.normal.dot(P(nx * d, 0, nz * d)) < 0:
                    f.normal_flip()
        n = len(g); cs = sum(p[0] for p in g) / n; cy = sum(p[1] for p in g) / n
        for i in range(n):
            (sa, ya), (sb, yb) = g[i], g[(i + 1) % n]
            faccia(bm, [W(sa, ya, -D), W(sb, yb, -D), W(sb, yb, D), W(sa, ya, D)], [a - b for a, b in zip(W(cs, cy, 0), W((sa + sb) / 2, (ya + yb) / 2, 0))])
    else:
        # i pezzi pieni attorno alle porte
        tagli = sorted((L / 2 + f.get('c', 0) - f['w'] / 2, L / 2 + f.get('c', 0) + f['w'] / 2, f['y1']) for f in porte)
        pezzi, a0 = [], 0.0
        for a, b, y1 in tagli:
            pezzi.append((a0, a, 0.0, HS)); pezzi.append((a, b, y1, HS)); a0 = b
        pezzi.append((a0, L, 0.0, HS))
        for s0, s1, y0, y1 in pezzi:
            if s1 - s0 < 1e-4:
                continue
            for d in lati:
                faccia(bm, [W(s0, y0, d), W(s1, y0, d), W(s1, y1, d), W(s0, y1, d)], (nx * d, 0, nz * d))
        for a, b, y1 in tagli:   # le spalle e l'architrave
            faccia(bm, [W(a, 0, -D), W(a, y1, -D), W(a, y1, D), W(a, 0, D)], (ux, 0, uz))
            faccia(bm, [W(b, 0, -D), W(b, y1, -D), W(b, y1, D), W(b, 0, D)], (-ux, 0, -uz))
            faccia(bm, [W(a, y1, -D), W(b, y1, -D), W(b, y1, D), W(a, y1, D)], (0, -1, 0))
    uv_mondo(bm, 1 / 3)
    return _bm_ob(nome, bm, mat, G['guscio'], (0, 0, 0), (0, 0, 0))


def cubo(nome, mat, c, dim, ry=0.0, rot=None):
    """Una scatola come BoxGeometry di three (l'immagine intera su ogni faccia), girata di ry attorno a y."""
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('tex')
    w, h, d = [x / 2 for x in dim]
    for ax, s in ((0, 1), (0, -1), (1, 1), (1, -1), (2, 1), (2, -1)):
        u, v = [i for i in range(3) if i != ax]
        ang = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        pts = []
        for cu, cv in ang:
            q = [0, 0, 0]; q[ax] = s; q[u] = cu; q[v] = cv; pts.append(q)
        vs = [bm.verts.new(P(q[0] * w, q[1] * h, q[2] * d)) for q in pts]
        f = bm.faces.new(vs); f.normal_update()
        if f.normal.dot(P(*[s if i == ax else 0 for i in range(3)])) < 0:
            f.normal_flip()
        for lp in f.loops:
            co = lp.vert.co; q = (co.x / w, co.z / h, -co.y / d)
            n = [(q[i] + 1) / 2 for i in range(3)]
            if ax == 1:
                lp[uvl].uv = (n[0], 1 - n[2] if s > 0 else n[2])
            elif ax == 0:
                lp[uvl].uv = (1 - n[2] if s > 0 else n[2], n[1])
            else:
                lp[uvl].uv = (n[0] if s > 0 else 1 - n[0], n[1])
    C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    Tm = Matrix.Translation(Vector(c)) @ Euler(rot or (0, ry, 0), 'ZYX').to_matrix().to_4x4()
    bm.transform(C @ Tm @ C.inverted())
    return _bm_ob(nome, bm, mat, G['guscio'], (0, 0, 0), (0, 0, 0))


def guscio():
    muro = M('muro', 0, 0, 0.25)
    stucco = M('stucco', 0, tinta=tuple(lin(0xece8e0)))
    legno = M('legno', 3)
    k = [0]

    def pa(x0, z0, x1, z1, fori=(), dentro=()):
        k[0] += 1
        parete(f'muro_{k[0]}', muro, x0, z0, x1, z1, fori, dentro)
        L = math.hypot(x1 - x0, z1 - z0); ux, uz = (x1 - x0) / L, (z1 - z0) / L; ry = -math.atan2(uz, ux)
        # il battiscopa, interrotto alle porte; il cornicione
        tagli = sorted((L / 2 + f.get('c', 0) - f['w'] / 2, L / 2 + f.get('c', 0) + f['w'] / 2) for f in fori if not f.get('rotto') and f['y0'] < 0.2)
        a0 = 0.0
        for j, (a, b) in enumerate(tagli + [(L, L)]):
            if a - a0 > 0.05:
                m = (a0 + a) / 2
                cubo(f'battiscopa_{k[0]}_{j}', legno, (x0 + ux * m, 0.08, z0 + uz * m), (a - a0, 0.16, 0.4), ry)
            a0 = b
        cubo(f'cornicione_{k[0]}', stucco, (x0 + ux * L / 2, HS - 0.09, z0 + uz * L / 2), (L, 0.18, 0.44), ry)
        cubo(f'cornicione_{k[0]}_b', stucco, (x0 + ux * L / 2, HS - 0.24, z0 + uz * L / 2), (L, 0.06, 0.38), ry)
    ING, CAR, INC = (0, -3), (0, -12), (0, -24)   # le tre sale
    pa(-4, 0, 4, 0, [dict(w=1.4, y0=0, y1=2.4)], [ING]); pa(-4, 0, -4, -6, (), [ING]); pa(4, 0, 4, -6, (), [ING])
    pa(-6, -6, 6, -6, [PORTA], [ING, CAR])
    pa(-6, -6, -6, -18, (), [CAR]); pa(6, -6, 6, -18, (), [CAR])
    pa(-6, -18, 6, -18, [PORTA], [CAR, INC])
    pa(-6, -18, -6, -30, (), [INC]); pa(6, -18, 6, -30, [dict(w=2.4, y0=2.3, y1=3.8, rotto=True, pts=FINESTRA)], [INC]); pa(-6, -30, 6, -30, (), [INC])
    # le cornici delle porte
    for j, z in enumerate((-6, -18)):
        for kk in (-1, 1):
            cubo(f'stipite_{j}_{kk}', legno, (kk * 1.37, 1.5, z), (0.14, 3.0, 0.42))
        cubo(f'architrave_{j}', legno, (0, 3.06, z), (2.88, 0.16, 0.42))
    # il pavimento di marmo, i controsoffitti (in mezzo, sfondato)
    pav = M('marmo', 1)
    bm = bmesh.new(); faccia(bm, [(-6, 0, -30), (6, 0, -30), (6, 0, 0), (-6, 0, 0)], (0, 1, 0)); uv_mondo(bm, 1 / 3)
    _bm_ob('pavimento', bm, pav, G['guscio'], (0, 0, 0), (0, 0, 0))
    so = M('soffitto', 2)

    def soffitto(nome, x0, x1, z0, z1, buco=None):
        bm = bmesh.new()
        if buco:
            ed = []
            for gi in ([(x0, z0), (x1, z0), (x1, z1), (x0, z1)], buco):
                vs = [bm.verts.new(P(x, HS, z)) for x, z in gi]
                for i in range(len(vs)):
                    ed.append(bm.edges.new((vs[i], vs[(i + 1) % len(vs)])))
            bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=ed)
            for f in bm.faces:
                f.normal_update()
                if f.normal.z > 0:
                    f.normal_flip()
            # il bordo rotto: lo spessore della soletta, visto da sotto
            n = len(buco)
            for i in range(n):
                (xa, za), (xb, zb) = buco[i], buco[(i + 1) % n]
                faccia(bm, [(xa, HS, za), (xb, HS, zb), (xb, HS + 0.25, zb), (xa, HS + 0.25, za)], (BUCO['x'] - (xa + xb) / 2, 0, BUCO['z'] - (za + zb) / 2))
        else:
            faccia(bm, [(x0, HS, z0), (x1, HS, z0), (x1, HS, z1), (x0, HS, z1)], (0, -1, 0))
        uv_mondo(bm, 1 / 2.4)
        _bm_ob(nome, bm, so, G['guscio'], (0, 0, 0), (0, 0, 0))
    soffitto('soffitto_ingresso', -4, 4, -6, 0)
    soffitto('soffitto_carta', -6, 6, -18, -6, BUCO_PTS)
    soffitto('soffitto_inchiostro', -6, 6, -30, -18)
    # i binari delle luci
    ferro_m = mat_sporco('binario', lin(0x2a2a28), 0.4, 0.2)
    for z in (-9, -15, -21, -27):
        scatola(f'binario_{z}', G['guscio'], ferro_m, (10, 0.05, 0.07), (0, HS - 0.3, z))


# ================================================================== il ferro: i portali che tengono su le sale
def ferro():
    c = G['guscio']; cs = G['semplici']
    ac = mat_acciaio('acciaio_mostra', (0.045, 0.045, 0.048), 0.45)
    ac2 = mat_acciaio('acciaio_mostra_chiaro', (0.08, 0.08, 0.082), 0.5)
    ch = []
    for i, z in enumerate(PORTALI):
        yt = HS - 0.36   # sotto il cornicione
        trave_h(f'portale_{i}_trave', c, ac, (-5.7, yt, z), (5.7, yt, z), alt=0.28, lar=0.18, sp=0.02)
        for s in (-1, 1):
            x = s * (6 - 0.15 - 0.15)
            trave_h(f'portale_{i}_pilastro_{s}', c, ac, (x, 0, z), (x, yt + 0.14, z), alt=0.3, lar=0.26, sp=0.025, ruota=math.pi / 2)
            scatola(f'portale_{i}_piastra_{s}', c, ac2, (0.42, 0.02, 0.44), (x, 0.01, z))
            scatola(f'portale_{i}_nodo_{s}', c, ac2, (0.02, 0.5, 0.3), (x - s * 0.16, yt - 0.1, z))   # il fazzoletto all'angolo
            for k in range(1, 14):
                for dz in (-0.09, 0.09):
                    ch.append(((x - s * 0.15, k * 0.28, z + dz), (-s, 0, 0)))
            for dy in (-0.25, -0.05, 0.15):
                ch.append(((x - s * 0.17, yt - 0.1 + dy, z), (-s, 0, 0)))
        for k in range(12):
            x = -5.3 + k * 10.6 / 11
            ch.append(((x, yt - 0.14, z - 0.06), (0, -1, 0))); ch.append(((x, yt - 0.14, z + 0.06), (0, -1, 0)))
    chiodi('chiodi_mostra', cs, ac2, ch, r=0.016)


# ================================================================== le luci (come mostra.js: il giorno grigio dal buco e dalla finestra)
def luci():
    c = G['luci']; sc = bpy.context.scene
    w = bpy.data.worlds.new('mondo'); sc.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    bg = w.node_tree.nodes.get('Background')   # il cielo coperto, fuori
    bg.inputs['Color'].default_value = (*lin(0xb8c0c8), 1); bg.inputs['Strength'].default_value = 0.6
    w.light_settings.distance = 1.2

    def punto(nome, pos, hexc, potenza, r=0.1):
        l = bpy.data.lights.new(nome, 'POINT'); l.energy = potenza; l.color = lin(hexc); l.shadow_soft_size = r
        o = bpy.data.objects.new(nome, l); c.objects.link(o); o.location = P(*pos)

    def area(nome, pos, verso, hexc, potenza, w, h):
        l = bpy.data.lights.new(nome, 'AREA'); l.energy = potenza; l.color = lin(hexc); l.shape = 'RECTANGLE'; l.size = w; l.size_y = h
        o = bpy.data.objects.new(nome, l); c.objects.link(o); o.location = P(*pos); o.rotation_euler = guarda(P(*pos), P(*verso))
    area('buco', (BUCO['x'], HS + 0.6, BUCO['z']), (BUCO['x'], 0, BUCO['z']), 0xe4ecf4, 900, 5.0, 4.0)
    area('finestra', (6.8, 3.1, -24), (-1, 0, -24.5), 0xf4e8d4, 400, 2.4, 1.5)
    punto('neon_ingresso', (0, HS - 0.4, -3), 0xe8eef0, 20)
    punto('whisky', (-3.4, 2.6, -3), 0xffe2c0, 15)
    punto('uscita', (0, 2.5, -0.8), 0x3aff7a, 4)
    for x, z in ((-3, -9), (3, -15), (-3, -21), (3, -27)):
        punto(f'faretto_{x}_{z}', (x, 3.3, z), 0xffe0b0, 20)


def costruisci():
    azzera()
    for k in ('guscio', 'semplici', 'luci'):
        G[k] = collezione(k.upper())
    guscio()
    ferro()
    luci()
    print('OGGETTI', len(bpy.data.objects), flush=True)


def pesi(mn):
    if mn.startswith(('muro', 'marmo', 'soffitto')):
        return 1.0
    if mn.startswith(('stucco', 'legno')):
        return 0.6
    return 0.45


if __name__ == '__main__':
    a = args()
    costruisci()
    if a.salva:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(a.salva))
    if a.anteprima:
        sala.anteprima(a, CAMERE)
    if a.esporta:
        bpy.context.scene.cycles.use_adaptive_sampling = False
        sala.esporta(os.path.abspath(a.esporta), a.lato, a.campioni, 'mostra', pesi, 1024)
