"""GLI STRUMENTI. Ognuno e' costruito in un suo sistema "canonico", e restituisce la mesh e i punti
dove vanno le mani (per la cinematica delle braccia, qui e poi nel sito).

Archi:   le corde lungo +Z (z=0 il fondo della cassa), il piano armonico guarda -Y, la larghezza lungo X.
Arco:    lungo +X, il tallone in 0.
Fiati:   l'imboccatura in 0; il corpo verso -Y (davanti al musicista).
Il resto (timpani, gong, piano...): appoggiato a terra in z=0, il davanti verso -Y.
"""
import bmesh, math
from mathutils import Vector, Matrix
from util import *
import materiali as M

_CACHE = {}


def _una(chiave, fz):
    if chiave not in _CACHE:
        _CACHE[chiave] = fz()
    return _CACHE[chiave]


def _interp(xs, ys, x):
    for i in range(len(xs) - 1):
        if xs[i] <= x <= xs[i + 1]:
            q = (x - xs[i]) / (xs[i + 1] - xs[i]); q = q * q * (3 - 2 * q)
            return ys[i] + (ys[i + 1] - ys[i]) * q
    return ys[-1]


def sagoma_violino(L, W, n=28):
    """Il contorno della cassa (meta' larghezza in funzione della lunghezza): le due pance e la vita."""
    T = [0, 0.04, 0.2, 0.36, 0.5, 0.62, 0.78, 0.94, 1.0]
    H = [0.22, 0.72, 1.0, 0.86, 0.56, 0.7, 0.8, 0.58, 0.2]
    dx = [(_interp(T, H, i / n) * W / 2, i / n * L) for i in range(n + 1)]
    return [(x, z) for x, z in dx] + [(-x, z) for x, z in reversed(dx)]


# =========================== ARCHI ===========================
def arco_mesh(L):
    def f():
        P = Pezzi()
        P(M.legno_strumento('legno_arco', '#3a1a0c'), bm_cilindro, 0.005, 0.0035, L, 8, (L / 2, 0, 0), 'X', liscio=True)
        P(M.semplice('crine', '#d8d2c0', 0.7), bm_cubo, L * 0.92, 0.004, 0.001, (L * 0.5, 0, -0.012))
        P(M.lacca_nera(), bm_cubo, 0.04, 0.012, 0.022, (0.02, 0, -0.006))         # il tallone
        return P.mesh('arco_%d' % int(L * 100))
    return _una(('arco', L), f)


def archi_mesh(tipo):
    """violino, viola, violoncello, contrabbasso. Restituisce (mesh, punti)."""
    D = {'violino': (0.355, 0.205, 0.045, 0.16, 0.0),
         'viola': (0.41, 0.235, 0.05, 0.18, 0.0),
         'violoncello': (0.76, 0.44, 0.13, 0.33, 0.38),
         'contrabbasso': (1.12, 0.66, 0.2, 0.5, 0.4)}[tipo]
    L, W, sp, collo, puntale = D

    def f():
        legno = M.legno_strumento('legno_' + tipo, '#6a2a0e' if tipo in ('violino', 'viola') else '#5a220c')
        ebano = M.lacca_nera('ebano')
        P = Pezzi()
        con = sagoma_violino(L, W)
        # la cassa: il contorno estruso lungo Y (bombata con lo smusso)
        v = P(legno, bm_prisma, con, -sp / 2, sp / 2, liscio=True)
        P.muovi(v, Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, 1, 0, 0), (0, 0, 0, 1))))  # (x, z, y) -> (x, y, z)
        # le bombature: due ellissoidi schiacciati sopra e sotto
        for s in (-1, 1):
            P(legno, bm_sfera, 1, 16, 10, (0, s * sp * 0.48, L * 0.5), (W * 0.42, sp * 0.18, L * 0.47), liscio=True)
        # il manico, la tastiera, il riccio
        P(legno, bm_cubo, W * 0.12, sp * 0.5, collo, (0, -sp * 0.1, L + collo / 2))
        P(ebano, bm_cubo, W * 0.16, sp * 0.16, collo + L * 0.35, (0, -sp * 0.48, L + collo / 2 - L * 0.17))
        P(legno, bm_cubo, W * 0.13, sp * 0.5, L * 0.12, (0, -sp * 0.1, L + collo + L * 0.06))
        P(legno, bm_cilindro, W * 0.1, W * 0.1, W * 0.14, 12, (0, -sp * 0.1, L + collo + L * 0.14), 'X', liscio=True)
        # il ponticello, la cordiera, le corde
        P(M.semplice('acero', '#8a6a48', 0.6), bm_cubo, W * 0.26, 0.006, L * 0.055, (0, -sp * 0.6, L * 0.38))
        P(ebano, bm_cubo, W * 0.18, sp * 0.1, L * 0.24, (0, -sp * 0.55, L * 0.14))
        for k in range(4):
            x = (k - 1.5) * W * 0.045
            P(M.cromo('corda'), bm_cubo, 0.0016 * (L / 0.36) ** 0.5, 0.0016, L * 0.75 + collo, (x, -sp * 0.66, L * 0.12 + (L * 0.75 + collo) / 2))
        if puntale:
            P(M.cromo(), bm_cilindro, 0.006, 0.004, puntale, 6, (0, 0, -puntale / 2))
        else:   # la mentoniera
            P(ebano, bm_sfera, 1, 10, 6, (W * 0.18, -sp * 0.5, L * 0.06), (W * 0.18, sp * 0.25, L * 0.08))
        return P.mesh(tipo)

    me = _una(('archi', tipo), f)
    punti = {'ponticello': L * 0.38, 'contatto': L * 0.47, 'tastiera': L + collo * 0.55, 'testa': L + collo + L * 0.15,
             'faccia': -sp * 0.66, 'puntale': -puntale, 'arco': {'violino': 0.74, 'viola': 0.74, 'violoncello': 0.72, 'contrabbasso': 0.7}[tipo]}
    return me, punti


# =========================== FIATI ===========================
def tromba_mesh():
    def f():
        P = Pezzi(); o = M.ottone()
        P(o, bm_tubo, [(0, 0, 0), (0, -0.18, 0)], 0.006, 8)                         # il bocchino e la canna
        P(o, bm_tubo, [(0, -0.18, 0), (0, -0.3, 0), (0, -0.33, -0.02), (0, -0.3, -0.045), (0, -0.08, -0.045), (0, -0.05, -0.065), (0, -0.08, -0.085), (0, -0.2, -0.085)], 0.0065, 8)
        for k in range(3):                                                             # i pistoni
            P(o, bm_cilindro, 0.011, 0.011, 0.09, 12, (0, -0.15 - k * 0.026, -0.04))
            P(M.semplice('madreperla', '#e8e2d4', 0.3), bm_cilindro, 0.009, 0.009, 0.01, 10, (0, -0.15 - k * 0.026, 0.01))
        P(o, bm_tubo, [(0, -0.2 + 0.0, -0.045 + 0.0), (0, -0.52, -0.045)], lambda q: 0.0065 + 0.055 * q ** 4, 16, liscio=True)
        return P.mesh('tromba')
    return _una('tromba', f)


def trombone_mesh():
    def f():
        P = Pezzi(); o = M.ottone()
        P(o, bm_tubo, [(0, 0, 0), (0, -0.7, 0)], 0.007, 8)                            # la coulisse
        P(o, bm_tubo, [(0.0, -0.7, 0), (0, -0.73, -0.04), (0, -0.7, -0.08)], 0.007, 8)
        P(o, bm_tubo, [(0, -0.7, -0.08), (0, -0.02, -0.08)], 0.007, 8)
        P(o, bm_tubo, [(0, 0.02, 0), (0, 0.15, 0.02), (0.04, 0.2, 0.06), (0.08, 0.12, 0.08)], 0.008, 8)
        P(o, bm_tubo, [(0.08, 0.12, 0.08), (0.08, -0.48, 0.08)], lambda q: 0.008 + 0.1 * q ** 5, 18, liscio=True)
        return P.mesh('trombone')
    return _una('trombone', f)


def corno_mesh():
    """Il corno: le spire tonde in piano (X verticale), la campana che guarda indietro a destra."""
    def f():
        P = Pezzi(); o = M.ottone()
        for k, r in enumerate((0.13, 0.115, 0.1)):
            pts = [(0.0 + k * 0.012, -0.15 + r * math.cos(a), r * math.sin(a)) for a in [i * 2 * math.pi / 36 for i in range(37)]]
            P(o, bm_tubo, pts, 0.0065, 8)
        P(o, bm_tubo, [(0, 0, 0), (0, -0.06, -0.02), (0, -0.12, -0.08)], 0.005, 8)
        P(o, bm_tubo, [(-0.02, -0.28, 0.0), (-0.06, -0.26, -0.1), (-0.14, -0.16, -0.14), (-0.24, -0.06, -0.12)], lambda q: 0.01 + 0.15 * q ** 4, 18, liscio=True)
        for k in range(3):
            P(o, bm_cilindro, 0.01, 0.01, 0.06, 10, (-0.02, -0.13 - k * 0.025, 0.09), 'X')
        return P.mesh('corno')
    return _una('corno', f)


def tuba_mesh():
    """La tuba: il corpo grosso verticale e la campana in alto; z=0 il fondo."""
    def f():
        P = Pezzi(); o = M.ottone()
        P(o, bm_tubo, [(0, 0, 0.1), (0, 0, 0.25), (0, 0, 0.55), (0, 0, 0.75), (0, 0, 0.95)], lambda q: 0.05 + 0.2 * q ** 3.5, 20, liscio=True)
        P(o, bm_tubo, [(0.0, 0.0, 0.1), (0, -0.12, 0.02), (0, -0.2, 0.12), (0, -0.17, 0.45), (0, -0.08, 0.5)], 0.035, 12, liscio=True)
        for k in range(4):
            P(o, bm_cilindro, 0.016, 0.016, 0.12, 10, (-0.04 + k * 0.035, -0.12, 0.5))
        P(o, bm_tubo, [(0, -0.08, 0.5), (0, -0.05, 0.62), (0, -0.1, 0.72), (0, -0.22, 0.7)], 0.008, 8)
        return P.mesh('tuba')
    return _una('tuba', f)


def flauto_mesh():
    def f():
        P = Pezzi(); a = M.cromo('argento')
        P(a, bm_cilindro, 0.0095, 0.0095, 0.66, 12, (0.33 - 0.05, 0, 0), 'X', liscio=True)
        for k in range(8):
            P(a, bm_cilindro, 0.007, 0.007, 0.006, 8, (0.12 + k * 0.05, 0, 0.01))
        return P.mesh('flauto')
    return _una('flauto', f)


def clarinetto_mesh():
    def f():
        P = Pezzi(); n = M.lacca_nera('ebano')
        P(n, bm_cilindro, 0.014, 0.014, 0.58, 12, (0, 0, -0.29), liscio=True)
        P(n, bm_cilindro, 0.014, 0.035, 0.06, 16, (0, 0, -0.61), liscio=True)
        for k in range(6):
            P(M.cromo(), bm_cilindro, 0.016, 0.016, 0.006, 10, (0, 0, -0.08 - k * 0.08))
        return P.mesh('clarinetto')
    return _una('clarinetto', f)


# =========================== ARPA E PIANOFORTE ===========================
def arpa_mesh():
    """L'arpa da concerto: z=0 la base; la colonna davanti (-Y), la cassa che sale all'indietro, il collo in alto."""
    def f():
        P = Pezzi(); oro = M.ottone('oro_arpa'); legno = M.legno_strumento('legno_arpa', '#8a6a3a')
        P(oro, bm_cubo, 0.36, 0.5, 0.12, (0, 0.0, 0.06))                         # lo zoccolo
        P(oro, bm_cilindro, 0.035, 0.03, 1.6, 16, (0, -0.2, 0.9), liscio=True)    # la colonna
        P(oro, bm_cilindro, 0.07, 0.055, 0.2, 16, (0, -0.2, 1.78), liscio=True)   # la corona
        # la cassa armonica: da dietro in basso a in alto davanti, si stringe
        P(legno, bm_tubo, [(0, 0.2, 0.12), (0, 0.12, 0.6), (0, 0.02, 1.1), (0, -0.08, 1.45)], lambda q: 0.13 * (1 - q * 0.7), 4, liscio=False)
        # il collo, curvo (la "S")
        coll = [(0, -0.2, 1.72), (0, -0.14, 1.66), (0, -0.07, 1.6), (0, 0.0, 1.58), (0, 0.06, 1.55), (0, 0.1, 1.48), (0, 0.06, 1.38), (0, -0.04, 1.36), (0, -0.09, 1.42)]
        P(oro, bm_tubo, coll, 0.03, 10, liscio=True)
        # le corde: dalla cassa al collo
        for k in range(28):
            q = k / 27
            a = Vector((0, 0.18 - 0.25 * q, 0.2 + 1.23 * q))
            zc = _interp([0, 0.3, 0.6, 1], [1.7, 1.58, 1.55, 1.42], q)
            b = Vector((0, a.y - 0.0, zc - 0.04))
            ln = (b - a).length
            v = P(M.semplice('corda_arpa', '#c09060' if k % 7 else '#7a1010', 0.5), bm_cilindro, 0.0018, 0.0018, ln, 4, (0, 0, ln / 2))
            P.muovi(v, trasla(a))
        return P.mesh('arpa')
    return _una('arpa', f)


def piano_mesh():
    """Il pianoforte a coda: la tastiera lungo X davanti (y=0, il pianista in y<0), la coda verso +Y.
    Il coperchio aperto, alzato sul lato destro."""
    def f():
        P = Pezzi(); lac = M.lacca_nera()
        con = [(-0.75, 0), (0.75, 0), (0.75, 0.35), (0.66, 0.78), (0.42, 1.12), (0.22, 1.42), (0.08, 1.72), (-0.18, 1.95), (-0.5, 2.0), (-0.75, 1.98)]
        P(lac, bm_prisma, con, 0.72, 1.0)
        P(M.semplice('interno_piano', '#6a4a24', 0.5), bm_prisma, [(x * 0.95, y * 0.97 + 0.03) for x, y in con], 0.995, 1.002)
        # il coperchio, ruotato sul bordo sinistro
        v = P(lac, bm_prisma, con, 0, 0.02)
        P.muovi(v, trasla((-0.75, 0, 1.0)) @ Matrix.Rotation(math.radians(-38), 4, 'Y') @ trasla((0.75, 0, 0)))
        P(lac, bm_cilindro, 0.01, 0.01, 0.95, 6, (0.5, 0.9, 1.48))              # l'asta
        # la tastiera
        P(lac, bm_cubo, 1.56, 0.32, 0.12, (0, -0.12, 0.72))
        P(M.semplice('tasti', '#e8e2d2', 0.35), bm_cubo, 1.4, 0.15, 0.02, (0, -0.16, 0.79))
        for k in range(36):
            x = -0.69 + k * 1.38 / 35
            if k % 7 in (2, 6):
                continue
            P(lac, bm_cubo, 0.012, 0.09, 0.016, (x, -0.13, 0.805))
        P(lac, bm_cubo, 1.5, 0.04, 0.12, (0, -0.02, 0.86))                       # la fronte del leggio
        P(lac, bm_cubo, 0.6, 0.02, 0.22, (0, 0.06, 1.12))                         # il leggio
        # le gambe e la lira dei pedali
        for x, y in ((-0.66, 0.08), (0.62, 0.12), (-0.55, 1.85)):
            P(lac, bm_cilindro, 0.05, 0.035, 0.72, 10, (x, y, 0.36))
        P(lac, bm_cubo, 0.18, 0.04, 0.62, (0, 0.1, 0.32))
        P(M.ottone(), bm_cubo, 0.16, 0.12, 0.02, (0, 0.04, 0.04))
        return P.mesh('pianoforte')
    return _una('pianoforte', f)


# =========================== PERCUSSIONI ===========================
def timpano_mesh(r):
    def f():
        P = Pezzi()
        v = P(M.rame(), bm_sfera, r, 32, 16, (0, 0, 0.78), (1, 1, 0.85), liscio=True)
        for vv in v:
            if vv.co.z > 0.78:
                vv.co.z = 0.78
        P(M.pelle_tamburo(), bm_cilindro, r * 1.02, r * 1.02, 0.02, 32, (0, 0, 0.79))
        P(M.metallo_nero(), bm_cilindro, r * 1.05, r * 1.05, 0.05, 32, (0, 0, 0.775), tappi=False)   # l'anello: aperto, non copre la pelle
        for k in range(3):
            a = k * 2 * math.pi / 3
            P(M.metallo_nero(), bm_tubo, [(0.0, 0, 0.5), (math.cos(a) * r * 0.75, math.sin(a) * r * 0.75, 0.04)], 0.012, 6)
        P(M.metallo_nero(), bm_cubo, 0.12, 0.08, 0.03, (0, -r * 0.6, 0.03))
        return P.mesh('timpano_%d' % int(r * 100))
    return _una(('timpano', r), f)


def campane_mesh():
    def f():
        P = Pezzi(); n = M.metallo_nero()
        for x in (-0.45, 0.45):
            P(n, bm_cilindro, 0.02, 0.02, 1.85, 8, (x, 0, 0.92))
            P(n, bm_cubo, 0.06, 0.5, 0.04, (x, 0, 0.02))
        P(n, bm_cubo, 0.94, 0.05, 0.05, (0, 0, 1.82))
        for k in range(9):
            x = -0.38 + k * 0.095; h = 1.5 - k * 0.07
            P(M.ottone(), bm_cilindro, 0.019, 0.019, h, 12, (x, 0, 1.75 - h / 2 - 0.05), liscio=True)
        return P.mesh('campane')
    return _una('campane', f)


def gong_mesh():
    """Il telaio e il gong; il disco e' un oggetto a parte (vibra)."""
    def f():
        P = Pezzi(); n = M.metallo_nero()
        for x in (-0.68, 0.68):
            P(n, bm_cilindro, 0.03, 0.03, 1.9, 8, (x, 0, 0.95))
            P(n, bm_cubo, 0.08, 0.6, 0.05, (x, 0, 0.025))
        P(n, bm_cilindro, 0.035, 0.035, 1.4, 8, (0, 0, 1.88), 'X')
        for x in (-0.25, 0.25):
            P(M.semplice('corda_gong', '#3a3020', 0.8), bm_cilindro, 0.004, 0.004, 0.42, 4, (x * 0.8, 0, 1.68))
        return P.mesh('gong_telaio')
    return _una('gong_telaio', f)


def gong_disco_mesh():
    def f():
        P = Pezzi(); b = M.bronzo()
        P(b, bm_cilindro, 0.55, 0.55, 0.025, 48, (0, 0, 0), 'Y', liscio=True)
        P(b, bm_tubo, [(0.55 * math.cos(a), 0, 0.55 * math.sin(a)) for a in [i * 2 * math.pi / 48 for i in range(49)]], 0.025, 8, liscio=True)
        P(M.bronzo('bronzo_scuro'), bm_sfera, 0.12, 20, 10, (0, -0.012, 0), (1, 0.25, 1), liscio=True)
        return P.mesh('gong_disco')
    return _una('gong_disco', f)


def tamburo(P, r, h, centro, asse='Z', pelle=None, fusto=None):
    c = Vector(centro)
    P(fusto or M.lacca_nera('fusto_batteria'), bm_cilindro, r, r, h, 24, tuple(c), asse, liscio=True)
    d = {'Z': Vector((0, 0, 1)), 'Y': Vector((0, 1, 0)), 'X': Vector((1, 0, 0))}[asse]
    for s in (-1, 1):
        P(M.cromo(), bm_cilindro, r * 1.03, r * 1.03, 0.012, 24, tuple(c + d * s * h / 2), asse, tappi=False)
        P(pelle or M.pelle_tamburo(), bm_cilindro, r * 0.99, r * 0.99, 0.006, 24, tuple(c + d * s * (h / 2 + 0.012)), asse)


def piatto(P, r, centro, alto):
    x, y, z = centro
    P(M.cromo(), bm_cilindro, 0.01, 0.008, alto, 6, (x, y, alto / 2))
    P(M.bronzo('bronzo_piatti'), bm_cilindro, r, 0.02, 0.025, 32, (x, y, alto + 0.01), liscio=True)
    for k in range(3):
        a = k * 2 * math.pi / 3
        P(M.cromo(), bm_tubo, [(x, y, 0.35), (x + 0.25 * math.cos(a), y + 0.25 * math.sin(a), 0.0)], 0.007, 6)


def batteria_mesh():
    def f():
        P = Pezzi()
        tamburo(P, 0.28, 0.42, (0, 0.1, 0.3), 'Y')                         # la cassa
        tamburo(P, 0.15, 0.2, (-0.18, 0.12, 0.72), 'Z')                    # i tom
        tamburo(P, 0.17, 0.22, (0.18, 0.12, 0.72), 'Z')
        tamburo(P, 0.2, 0.36, (0.5, 0.35, 0.36), 'Z')                      # il timpano
        tamburo(P, 0.17, 0.12, (-0.42, 0.35, 0.6), 'Z', fusto=M.cromo())   # il rullante
        piatto(P, 0.19, (-0.72, 0.4, 0.0), 0.85)                           # il charleston
        piatto(P, 0.26, (-0.55, -0.05, 0.0), 1.25)
        piatto(P, 0.28, (0.62, -0.05, 0.0), 1.3)
        P(M.lacca_nera(), bm_cilindro, 0.16, 0.16, 0.08, 16, (0.0, 0.75, 0.55))   # lo sgabello
        P(M.cromo(), bm_cilindro, 0.02, 0.02, 0.5, 6, (0.0, 0.75, 0.26))
        return P.mesh('batteria')
    return _una('batteria', f)


def tastiera_perc_mesh(tipo):
    """marimba (legno) o vibrafono (metallo): il telaio, le barre, i risonatori."""
    def f():
        P = Pezzi(); n = M.metallo_nero()
        barra = M.legno_strumento('palissandro', '#5a2a18') if tipo == 'marimba' else M.semplice('alluminio', '#a8aaa8', 0.25, 1.0)
        Lt = 1.9 if tipo == 'marimba' else 1.4
        for s in (-1, 1):
            P(n, bm_cubo, 0.05, 0.6, 0.05, (s * Lt / 2, 0, 0.86))
            P(n, bm_cubo, 0.05, 0.05, 0.86, (s * Lt / 2, -0.25, 0.43))
            P(n, bm_cubo, 0.05, 0.05, 0.86, (s * Lt / 2, 0.25, 0.43))
        P(n, bm_cubo, Lt, 0.04, 0.04, (0, -0.22, 0.88)); P(n, bm_cubo, Lt, 0.04, 0.04, (0, 0.22, 0.88))
        nb = 30 if tipo == 'marimba' else 22
        for k in range(nb):
            x = -Lt / 2 + 0.06 + k * (Lt - 0.12) / (nb - 1); l = 0.42 - 0.22 * k / nb
            P(barra, bm_cubo, (Lt - 0.12) / nb * 0.85, l, 0.025, (x, -0.1 + (0.42 - l) * 0.3, 0.92))
            P(n if tipo == 'marimba' else M.cromo(), bm_cilindro, 0.022, 0.022, 0.15 + 0.4 * (1 - k / nb), 10, (x, 0.0, 0.86 - (0.15 + 0.4 * (1 - k / nb)) / 2))
        return P.mesh(tipo)
    return _una(tipo, f)


def grancassa_mesh():
    def f():
        P = Pezzi()
        tamburo(P, 0.46, 0.4, (0, 0, 0.75), 'Y', fusto=M.legno_strumento('fusto_grancassa', '#4a2412'))
        n = M.metallo_nero()
        for x in (-0.4, 0.4):
            P(n, bm_tubo, [(x, 0, 0.75), (x * 1.1, -0.2, 0.0)], 0.018, 6)
            P(n, bm_tubo, [(x, 0, 0.75), (x * 1.1, 0.2, 0.0)], 0.018, 6)
        return P.mesh('grancassa')
    return _una('grancassa', f)


# =========================== LEGGII E SEDIE ===========================
def leggio_mesh():
    """Il leggio: tre piedi, l'asta, il piano inclinato verso chi suona (+Y) con lo spartito. z=0 a terra."""
    def f():
        P = Pezzi(); n = M.metallo_nero()
        for k in range(3):
            a = k * 2 * math.pi / 3 + 0.5
            P(n, bm_tubo, [(0, 0, 0.32), (0.26 * math.cos(a), 0.26 * math.sin(a), 0.0)], 0.007, 6)
        P(n, bm_cilindro, 0.011, 0.009, 0.82, 8, (0, 0, 0.72))
        v = P(n, bm_cubo, 0.5, 0.012, 0.34, (0, 0, 0))
        v += P(M.carta(), bm_cubo, 0.44, 0.004, 0.3, (0, 0.009, 0.0))
        v += P(n, bm_cubo, 0.5, 0.05, 0.012, (0, 0.025, -0.17))
        P.muovi(v, trasla((0, 0.0, 1.12)) @ Matrix.Rotation(math.radians(28), 4, 'X'))
        return P.mesh('leggio')
    return _una('leggio', f)


def sedia_mesh():
    """La sedia d'orchestra nera: seduta, schienale (dietro = +Y), quattro gambe di ferro."""
    def f():
        P = Pezzi(); n = M.metallo_nero(); s = M.semplice('seduta', '#101110', 0.7)
        P(s, bm_cubo, 0.44, 0.42, 0.05, (0, 0.04, 0.46))
        v = P(s, bm_cubo, 0.42, 0.03, 0.3, (0, 0, 0))
        P.muovi(v, trasla((0, 0.25, 0.75)) @ Matrix.Rotation(math.radians(-8), 4, 'X'))
        for x in (-0.19, 0.19):
            for y in (-0.14, 0.22):
                P(n, bm_cilindro, 0.011, 0.011, 0.45, 6, (x, y, 0.225))
            P(n, bm_cilindro, 0.011, 0.011, 0.5, 6, (x, 0.235, 0.72))
        return P.mesh('sedia')
    return _una('sedia', f)


def podio_mesh():
    def f():
        P = Pezzi(); n = M.sporco('podio', '#141614', 0.5, 0.0, '#4a524a', 0.4)
        P(n, bm_cubo, 1.0, 1.0, 0.26, (0, 0, 0.13))
        P(M.metallo_nero(), bm_cubo, 0.9, 0.03, 0.04, (0, 0.45, 1.05))
        for x in (-0.44, 0.44):
            P(M.metallo_nero(), bm_cilindro, 0.015, 0.015, 0.8, 6, (x, 0.45, 0.65))
        # il leggio del direttore, grande
        P(M.metallo_nero(), bm_cilindro, 0.02, 0.02, 0.9, 8, (0, 0.75, 0.45))
        v = P(M.metallo_nero(), bm_cubo, 0.7, 0.02, 0.45, (0, 0, 0))
        v += P(M.carta(), bm_cubo, 0.62, 0.006, 0.4, (0, -0.014, 0))
        P.muovi(v, trasla((0, 0.78, 1.05)) @ Matrix.Rotation(math.radians(-35), 4, 'X'))
        return P.mesh('podio')
    return _una('podio', f)
