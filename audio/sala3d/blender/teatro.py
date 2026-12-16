"""IL TEATRO ABBANDONATO: le pareti verdi che si sfaldano, le arcate, le balconate, l'arco di
proscenio, lo schermo grande, il palco di pietra crepata a gradoni, le poltrone rotte, i calcinacci,
i rampicanti secchi che pendono dai parapetti.

Misure in metri. Z in alto; il pubblico guarda verso +Y. Il direttore sta in (0, -1.5).
Punti che servono anche agli altri moduli sono esportati qui sotto (PALCO, GRADONI, SCHERMO)."""
import bpy, bmesh, math
from mathutils import Vector, Matrix
from util import *
import materiali as M

PALCO_Z = 0.45                    # il piano del palco
PODIO = (0.0, -2.5)
# i gradoni dietro: (z del piano, y del bordo davanti al centro, quanto curva il bordo)
GRADONI = [(0.85, 4.2, 0.012), (1.25, 6.7, 0.010), (1.65, 9.1, 0.0)]
SCHERMO = dict(x0=-7.4, x1=7.4, z0=4.1, z1=4.1 + 14.8 * 9 / 16, y=12.55)   # alto: le teste delle percussioni restano sotto il video
FONDO_Y = 13.0
LATO_X = 16.0
ALTO = 17.0


def _arco_punti(cx, cy, r, a0, a1, n):
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def prisma_piano(nome, contorno, spessore, piano='XZ', offset=0.0, mat=None, coll=None, sm=0.0):
    """Un contorno 2D estruso: in XZ (spessore lungo Y) o in YZ (spessore lungo X)."""
    bm = bmesh.new()
    bm_prisma(bm, contorno, 0, spessore)
    if piano == 'XZ':      # (u,v,w) -> (u, w, v)
        M3 = Matrix(((1, 0, 0), (0, 0, 1), (0, 1, 0)))
    else:                  # (u,v,w) -> (w, u, v)
        M3 = Matrix(((0, 0, 1), (1, 0, 0), (0, 1, 0)))
    for v in bm.verts:
        v.co = M3 @ v.co
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = oggetto(nome, mesh_da_bm(nome, bm), mat, coll)
    if piano == 'XZ':
        ob.location.y = offset
    else:
        ob.location.x = offset
    if sm:
        smussa(ob, sm, 2)
    return ob


def arcata(y0, y1, zi, zt, n=24):
    """Rettangolo con un arco ribassato scavato sotto: (u, z) da y0 a y1, l'imposta a zi, la sommita' zt."""
    pts = [(y0, zi), (y1, zi)]
    # sopra il muro pieno
    pts = [(y1, zi), (y1, zt + 2.2), (y0, zt + 2.2), (y0, zi)]
    # l'arco: da y0 a y1, mezzo ellisse
    c = (y0 + y1) / 2; a = (y1 - y0) / 2; h = zt - zi
    curva = [(c - a * math.cos(math.pi * i / n), zi + h * math.sin(math.pi * i / n)) for i in range(1, n)]
    return pts + curva


def costruisci(coll):
    muro = M.intonaco('intonaco')
    muro_scuro = M.intonaco('intonaco_scuro', 1.3)
    pietra = M.pietra_crepata()

    # ---------------- il pavimento della sala, le pareti, il soffitto ----------------
    bm = bmesh.new(); bm_cubo(bm, 2 * LATO_X, 32, 0.2, (0, -3, -0.1))
    oggetto('sala_pavimento', mesh_da_bm('sala_pavimento', bm), M.pavimento_sala(), coll)
    for s in (-1, 1):
        bm = bmesh.new(); bm_cubo(bm, 0.6, 32, ALTO, (s * (LATO_X + 0.3), -3, ALTO / 2))
        oggetto('parete_%s' % ('sx' if s < 0 else 'dx'), mesh_da_bm('parete', bm), muro, coll)
    bm = bmesh.new(); bm_cubo(bm, 2 * LATO_X, 0.6, ALTO, (0, FONDO_Y + 0.3, ALTO / 2))
    oggetto('parete_fondo', mesh_da_bm('parete_fondo', bm), muro, coll)
    bm = bmesh.new(); bm_cubo(bm, 2 * LATO_X, 32, 0.5, (0, -3, ALTO + 0.25))
    oggetto('soffitto', mesh_da_bm('soffitto', bm), muro_scuro, coll)

    # ---------------- l'arco di proscenio: la grande cornice sopra lo schermo ----------------
    con = arcata(-11.2, 11.2, 9.6, 14.2, 40)
    pr = prisma_piano('proscenio_arco', con, 1.2, 'XZ', FONDO_Y - 1.2, muro, coll, 0.05)
    # la modanatura che segue l'arco (un tubo)
    pts = [(-11.2 * math.cos(math.pi * i / 40), FONDO_Y - 1.25, 9.6 + 4.6 * math.sin(math.pi * i / 40)) for i in range(41)]
    bm = bmesh.new(); bm_tubo(bm, pts, 0.22, 10)
    oggetto('proscenio_modanatura', mesh_da_bm('modanatura', bm, True), muro, coll)
    for s in (-1, 1):   # i piedritti dell'arco
        bm = bmesh.new(); bm_cubo(bm, 1.6, 1.4, 9.6, (s * 12.0, FONDO_Y - 0.7, 4.8))
        ob = oggetto('proscenio_piedritto', mesh_da_bm('piedritto', bm), muro, coll); smussa(ob, 0.04)

    # ---------------- le arcate dei lati, i pilastri, le balconate ----------------
    for s in (-1, 1):
        lato = 'sx' if s < 0 else 'dx'
        X = s * 11.0
        for k, y in enumerate((-6.0, 3.0, 11.6)):
            pilastro(coll, 'pilastro_%s_%d' % (lato, k), (X, y), 1.5, 9.6, muro)
        # le arcate tra i pilastri, nel piano x = X
        for k, (y0, y1) in enumerate(((-5.25, 2.25), (3.75, 10.85))):
            con = arcata(y0, y1, 9.0, 12.8, 30)
            prisma_piano('arcata_%s_%d' % (lato, k), con, 1.5, 'YZ', X - 0.75, muro, coll, 0.04)
        # la balconata: il pavimento, il parapetto (che guarda il centro), la ringhiera
        balconata(coll, s, 4.6, -5.25, 10.85, muro)
        balconata(coll, s, 8.4, -5.25, 10.85, muro_scuro, alta=True)
        # il muro di fondo delle balconate e le porte scure
        for z0 in (0.0, 4.6):
            for y in (-2.0, 7.0):
                bm = bmesh.new(); bm_cubo(bm, 0.1, 1.6, 2.6, (s * (LATO_X - 0.05), y, z0 + 1.3))
                oggetto('porta_%s' % lato, mesh_da_bm('porta', bm), M.semplice('buio', '#020302', 1.0), coll)
        # le colonne grandi vicino a noi (fuori dalla sala, i bordi dell'inquadratura)
        pilastro(coll, 'colonna_fronte_%s' % lato, (s * 13.2, -12.0), 1.8, 11.0, muro, tonda=True)
        con = arcata(-11.1, -6.9, 11.0, 14.0, 20)
        prisma_piano('arcata_fronte_%s' % lato, con, 1.6, 'YZ', s * 13.2 - 0.8, muro, coll, 0.04)
    # i costoloni del soffitto
    for y in (-12.0, -6.0, 3.0, 11.6):
        pts = [(-LATO_X * math.cos(math.pi * i / 30), y, 13.0 + 3.9 * math.sin(math.pi * i / 30)) for i in range(31)]
        bm = bmesh.new(); bm_tubo(bm, pts, 0.32, 8)
        oggetto('costolone', mesh_da_bm('costolone', bm, True), muro_scuro, coll)

    # ---------------- lo schermo ----------------
    S = SCHERMO
    bm = bmesh.new()
    bm.faces.new([bm.verts.new((S['x0'], 0, S['z0'])), bm.verts.new((S['x1'], 0, S['z0'])), bm.verts.new((S['x1'], 0, S['z1'])), bm.verts.new((S['x0'], 0, S['z1']))])
    me = mesh_da_bm('schermo', bm)
    me.uv_layers.new(name='UVMap')
    uv = me.uv_layers[0].data
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
        uv[i].uv = c
    oggetto('SCHERMO', me, M.schermo(), coll, (0, S['y'], 0))
    # la cornice nera
    t = 0.28
    for nome, (cx, cz, w, h) in {'su': (0, S['z1'] + t / 2, S['x1'] - S['x0'] + 2 * t, t), 'giu': (0, S['z0'] - t / 2, S['x1'] - S['x0'] + 2 * t, t),
                                 'sx': (S['x0'] - t / 2, (S['z0'] + S['z1']) / 2, t, S['z1'] - S['z0']), 'dx': (S['x1'] + t / 2, (S['z0'] + S['z1']) / 2, t, S['z1'] - S['z0'])}.items():
        bm = bmesh.new(); bm_cubo(bm, w, 0.25, h, (cx, S['y'] + 0.1, cz))
        oggetto('schermo_cornice_' + nome, mesh_da_bm('cornice', bm), M.semplice('cornice_nera', '#060706', 0.7), coll)

    # ---------------- il palco: la piattaforma a mezzaluna, il gradino, i gradoni ----------------
    fronte = _arco_punti(0, 2.0, 7.6, 190, 350, 48)
    con = fronte + [(11.0, fronte[-1][1]), (11.0, FONDO_Y), (-11.0, FONDO_Y), (-11.0, fronte[0][1])]
    bm = bmesh.new(); bm_prisma(bm, con, 0, PALCO_Z)
    ob = oggetto('palco', mesh_da_bm('palco', bm), pietra, coll); smussa(ob, 0.03)
    fronte2 = _arco_punti(0, 2.0, 8.3, 188, 352, 48)
    con = fronte2 + [(11.6, fronte2[-1][1]), (11.6, 2.0), (-11.6, 2.0), (-11.6, fronte2[0][1])]
    bm = bmesh.new(); bm_prisma(bm, con, 0, 0.22)
    ob = oggetto('palco_gradino', mesh_da_bm('gradino', bm), pietra, coll); smussa(ob, 0.03)
    for i, (z, y, curva) in enumerate(GRADONI):
        z0 = PALCO_Z if i == 0 else GRADONI[i - 1][0]
        larg = 9.8 - i * 0.4
        bordo = [(x, y + curva * x * x) for x in [larg * (-1 + 2 * k / 30) for k in range(31)]]
        con = list(reversed(bordo))   # da destra a sinistra davanti...
        con = bordo + [(larg, FONDO_Y), (-larg, FONDO_Y)]
        bm = bmesh.new(); bm_prisma(bm, con, 0, z)
        ob = oggetto('gradone_%d' % (i + 1), mesh_da_bm('gradone', bm), pietra, coll); smussa(ob, 0.02)
    # le scale ai lati del palco
    for s in (-1, 1):
        for k in range(3):
            bm = bmesh.new(); bm_cubo(bm, 1.6, 0.36, PALCO_Z * (k + 1) / 3, (s * 10.3, 0.68 - 0.36 * (3 - k) + 0.18, PALCO_Z * (k + 1) / 6))
            oggetto('scala', mesh_da_bm('scala', bm), pietra, coll)

    poltrone(coll)
    calcinacci(coll)
    rampicanti(coll)


def pilastro(coll, nome, xy, lato, alto, mat, tonda=False):
    x, y = xy
    bm = bmesh.new()
    if tonda:
        bm_cilindro(bm, lato / 2, lato / 2 * 0.94, alto - 1.4, 32, (x, y, 0.7 + (alto - 1.4) / 2))
    else:
        bm_cubo(bm, lato, lato, alto - 1.4, (x, y, 0.7 + (alto - 1.4) / 2))
        # le scanalature: tre lesene sottili per faccia
        for k in (-1, 0, 1):
            bm_cubo(bm, 0.16, lato + 0.08, alto - 2.2, (x + k * lato * 0.3, y, 1.1 + (alto - 2.2) / 2))
            bm_cubo(bm, lato + 0.08, 0.16, alto - 2.2, (x, y + k * lato * 0.3, 1.1 + (alto - 2.2) / 2))
    bm_cubo(bm, lato * 1.3, lato * 1.3, 0.7, (x, y, 0.35))              # la base
    bm_cubo(bm, lato * 1.18, lato * 1.18, 0.18, (x, y, 0.79))
    bm_cilindro(bm, lato * 0.52, lato * 0.78, 0.6, 16, (x, y, alto - 0.4))   # il capitello (a campana)
    bm_cubo(bm, lato * 1.5, lato * 1.5, 0.3, (x, y, alto - 0.05))         # l'abaco
    bm_cubo(bm, lato * 1.3, lato * 1.3, 0.14, (x, y, alto + 0.17))
    ob = oggetto(nome, mesh_da_bm(nome, bm), mat, coll)
    smussa(ob, 0.03, 1)
    return ob


def balconata(coll, s, z, y0, y1, mat, alta=False):
    lato = 'sx' if s < 0 else 'dx'
    xf = s * 11.75            # il filo del parapetto
    xm = s * LATO_X
    bm = bmesh.new(); bm_cubo(bm, abs(xm - xf), y1 - y0, 0.35, ((xf + xm) / 2, (y0 + y1) / 2, z - 0.17))
    oggetto('balconata_piano_%s' % lato, mesh_da_bm('bal_piano', bm), mat, coll)
    # il parapetto pieno con i riquadri, la cornice sopra e sotto
    bm = bmesh.new()
    bm_cubo(bm, 0.3, y1 - y0, 1.0, (xf, (y0 + y1) / 2, z + 0.5))
    bm_cubo(bm, 0.5, y1 - y0, 0.16, (xf, (y0 + y1) / 2, z + 1.02))
    bm_cubo(bm, 0.55, y1 - y0, 0.3, (xf, (y0 + y1) / 2, z - 0.2))
    n = int((y1 - y0) / 1.2)
    for k in range(n):
        yc = y0 + (k + 0.5) * (y1 - y0) / n
        bm_cubo(bm, 0.36, (y1 - y0) / n - 0.35, 0.6, (xf - s * 0.02, yc, z + 0.5))      # il riquadro in rilievo
        bm_sfera(bm, 0.09, 8, 6, (xf - s * 0.2, yc, z + 0.5))                          # la borchia
    ob = oggetto('balconata_parapetto_%s' % lato, mesh_da_bm('bal_parapetto', bm), mat, coll); smussa(ob, 0.02, 1)
    # la ringhiera di ferro sopra il parapetto
    bm = bmesh.new()
    k = 0; y = y0 + 0.1
    while y < y1:
        bm_cilindro(bm, 0.012, 0.012, 0.55, 6, (xf, y, z + 1.38)); y += 0.18
    bm_cilindro(bm, 0.025, 0.025, y1 - y0, 8, (xf, (y0 + y1) / 2, z + 1.66), 'Y')
    oggetto('balconata_ringhiera_%s' % lato, mesh_da_bm('ringhiera', bm), M.semplice('oro_vecchio', '#b8861c', 0.45), coll)
    # qualche fila di poltrone dentro la balconata (si vedono gli schienali)
    pol = _poltrona_mesh()
    for fila in range(3):
        for k in range(int((y1 - y0 - 0.6) / 0.62)):
            if R.random() < 0.15:
                continue
            x = xf + s * (0.9 + fila * 0.95)
            oggetto('poltrona_balc', pol, M.velluto(), coll, (x, y0 + 0.4 + k * 0.62, z + fila * 0.25), (0, 0, math.radians(90 * s) + R.uniform(-0.05, 0.05)))


_POL = None


def _poltrona_mesh():
    """La poltrona del teatro: schienale curvo, seduta, i fianchi di ferro. Guarda verso +Y."""
    global _POL
    if _POL:
        return _POL
    bm = bmesh.new()
    bm_cubo(bm, 0.5, 0.48, 0.12, (0, 0.02, 0.44))            # la seduta
    bm_cubo(bm, 0.5, 0.1, 0.62, (0, -0.24, 0.78))            # lo schienale
    bm_cubo(bm, 0.46, 0.06, 0.5, (0, -0.19, 0.76))           # l'imbottitura dello schienale
    for x in (-0.27, 0.27):                                  # i fianchi (ghisa)
        bm_cubo(bm, 0.05, 0.5, 0.06, (x, -0.02, 0.62))
        bm_cubo(bm, 0.05, 0.08, 0.6, (x, -0.2, 0.3))
        bm_cubo(bm, 0.05, 0.4, 0.05, (x, -0.05, 0.03))
    _POL = mesh_da_bm('poltrona', bm)
    return _POL


def poltrone(coll):
    pol = _poltrona_mesh()
    rotta = None
    for fila in range(9):
        y = -7.4 - fila * 0.95
        z = fila * 0.06
        for k in range(36):
            x = -10.6 + k * 0.6
            if abs(x) < 0.45:
                continue
            r = R.random()
            if r < 0.12:
                continue                     # manca
            rot = (0, 0, R.uniform(-0.04, 0.04))
            loc = (x + R.uniform(-0.02, 0.02), y, z)
            if r < 0.22:                     # storta, inclinata, caduta in avanti
                rot = (R.uniform(-0.5, 0.25), R.uniform(-0.15, 0.15), R.uniform(-0.3, 0.3))
            oggetto('poltrona', pol, M.velluto(), coll, loc, rot)
        # il gradino della fila
        bm = bmesh.new(); bm_cubo(bm, 22, 0.95, z + 0.01, (0, y, (z + 0.01) / 2 - 0.005))
        oggetto('fila', mesh_da_bm('fila', bm), M.pavimento_sala(), coll)


def _sasso(bm, c, r):
    g = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r)
    for v in g['verts']:
        v.co = Vector((v.co.x * R.uniform(0.6, 1.3), v.co.y * R.uniform(0.6, 1.3), v.co.z * R.uniform(0.3, 0.7))) + Vector(c)


def calcinacci(coll):
    """Pezzi d'intonaco e di pietra caduti: sul palco (ai bordi, non dove si suona), sotto il palco, tra le poltrone."""
    bm = bmesh.new()
    for i in range(260):
        zona = R.random()
        if zona < 0.35:      # sul palco, verso i bordi e il fronte
            a = math.radians(R.uniform(190, 350)); rr = R.uniform(6.4, 7.4)
            x, y, z = rr * math.cos(a), 2.0 + rr * math.sin(a), PALCO_Z
        elif zona < 0.6:     # ai piedi del palco
            a = math.radians(R.uniform(185, 355)); rr = R.uniform(8.4, 9.8)
            x, y, z = rr * math.cos(a), 2.0 + rr * math.sin(a), 0.0
        elif zona < 0.8:     # tra le poltrone
            x, y, z = R.uniform(-11, 11), R.uniform(-17, -8), 0.05
        else:                # sotto le balconate e contro i pilastri
            s = R.choice((-1, 1)); x, y, z = s * R.uniform(11.8, 15.5), R.uniform(-8, 12), 0.0
        _sasso(bm, (x, y, z), R.uniform(0.03, 0.16) * (1.6 if R.random() < 0.1 else 1))
    oggetto('calcinacci', mesh_da_bm('calcinacci', bm), M.sporco('calcinaccio', '#4c3a34', 0.9, 0.0, '#8a7c70', 0.6), coll)
    # le assi spezzate e le lastre del palco sollevate davanti
    bm = bmesh.new()
    for i in range(14):
        a = math.radians(R.uniform(200, 340)); rr = R.uniform(7.9, 8.6)
        v = bm_cubo(bm, R.uniform(0.4, 1.1), R.uniform(0.25, 0.5), 0.06, (0, 0, 0))
        bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(R.uniform(-0.4, 0.4), 3, 'X') @ Matrix.Rotation(a + math.pi / 2, 3, 'Z'), verts=v)
        bmesh.ops.translate(bm, vec=(rr * math.cos(a), 2.0 + rr * math.sin(a), R.uniform(0.05, 0.25)), verts=v)
    oggetto('lastre_rotte', mesh_da_bm('lastre', bm), M.pietra_crepata(), coll)


def rampicanti(coll):
    """I rampicanti secchi: pendono dai parapetti delle balconate e dai capitelli, con le foglie morte."""
    tralci = bmesh.new(); fog = bmesh.new()
    attacchi = []
    for s in (-1, 1):
        for y in [-4.6, -3.2, 1.0, 5.5, 8.8, 10.2]:
            attacchi.append((s * 11.75, y + R.uniform(-0.4, 0.4), 4.6 + 1.0, R.uniform(1.6, 4.2)))
        for y in (-6.0, 3.0, 11.6):
            attacchi.append((s * 10.6, y, 9.4, R.uniform(1.5, 3.5)))
        for y in (-4.0, 6.0):
            attacchi.append((s * 11.75, y, 8.4 + 1.0, R.uniform(1.0, 2.6)))
    for (x, y, z, L) in attacchi:
        for f in range(R.randint(2, 4)):
            pts = []; px, py, pz = x + R.uniform(-0.1, 0.1), y + R.uniform(-0.3, 0.3), z
            fase = R.uniform(0, 6); n = 14
            for i in range(n + 1):
                q = i / n
                pts.append((px + math.copysign(1, x) * -0.06 * math.sin(q * 3 + fase), py + 0.25 * math.sin(q * 5 + fase), pz - q * L * R.uniform(0.6, 1.0) if i else pz))
            pts = [(p[0], p[1], z - (i / n) * L) for i, p in enumerate(pts)]
            bm_tubo(tralci, pts, lambda q: 0.018 * (1 - q * 0.7), 5)
            for i in range(2, n + 1):
                if R.random() < 0.7:
                    for _ in range(R.randint(1, 3)):
                        c = Vector(pts[i]) + Vector((R.uniform(-0.08, 0.08), R.uniform(-0.08, 0.08), R.uniform(-0.05, 0.05)))
                        g = bmesh.ops.create_circle(fog, cap_ends=True, segments=5, radius=R.uniform(0.04, 0.08))
                        bmesh.ops.scale(fog, vec=(1, 0.55, 1), verts=g['verts'])
                        bmesh.ops.rotate(fog, cent=(0, 0, 0), matrix=Matrix.Rotation(R.uniform(0, 6.3), 3, 'X') @ Matrix.Rotation(R.uniform(0, 6.3), 3, 'Z'), verts=g['verts'])
                        bmesh.ops.translate(fog, vec=c, verts=g['verts'])
    oggetto('rampicanti_tralci', mesh_da_bm('tralci', tralci, True), M.foglie(), coll)
    oggetto('rampicanti_foglie', mesh_da_bm('foglie', fog), M.foglie(), coll)


# ---------------- LE LUCI DELLA SALA (in coordinate Blender: le usa costruisci.py, e il sito le riceve nel json) ----------------
def _ribalta():
    """Le lampade bianche dal basso: lungo il bordo del palco, ai piedi dei pilastri e della parete di fondo."""
    L = []
    for a in (196, 218, 240, 261, 279, 300, 322, 344):
        x, y = 7.45 * math.cos(math.radians(a)), 2.0 + 7.45 * math.sin(math.radians(a))
        L.append(((x, y, PALCO_Z + 0.1), (x * 0.45, 2.0 + (y - 2.0) * 0.4, 2.8), 'palco'))
    for s in (-1, 1):
        for y in (-5.4, 3.2):
            L.append(((s * 10.1, y, 0.6), (s * 11.6, y + 0.4, 9.0), 'muro'))
        L.append(((s * 9.3, 11.8, 1.8), (s * 9.6, 13.0, 9.0), 'muro'))
    return L


PIEDI = _ribalta()
# i fari rossi dall'alto: (da, verso)
FARI = [((-6.8, 0.0, 13.5), (-4.6, -0.6, 0.5)), ((6.8, 0.0, 13.5), (4.6, -0.6, 0.5)),
        ((-4.2, 7.5, 14.0), (-3.0, 5.6, 1.2)), ((4.2, 7.5, 14.0), (3.0, 5.6, 1.2)),
        ((0.0, 9.5, 14.5), (0.0, 9.8, 1.7))]
