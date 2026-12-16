"""L'ORCHESTRA CON GLI OCCHI: i musicisti in nero con la testa a bulbo oculare, seduti attorno al
direttore; gli archi davanti a semicerchio, i legni e i corni sul primo gradone, gli ottoni sul
secondo, le percussioni (senza nessuno) in alto davanti allo schermo; le arpe a sinistra, il
pianoforte a sinistra sul gradone, i contrabbassi in piedi a destra.

Ogni musicista e' un vuoto "Mnn_<strumento>" (posizione e verso) con i pezzi figli, nominati per
l'animazione nel sito: _busto, _occhio, _braccio_sx_su/_giu, _mano_sx, ..., _strumento, _arco.
Il musicista guarda -Y nel suo sistema; la sua destra e' -X, la sua sinistra +X.
I punti dove vanno le mani si salvano come proprieta' (per la cinematica nel sito)."""
import bpy, bmesh, math
from mathutils import Vector, Matrix
from util import *
import materiali as M
import strumenti as S
from teatro import PODIO, PALCO_Z, GRADONI

CAMERA_OCCHI = Vector((0, -16.8, 5.0))   # gli occhi guardano chi guarda (come nella foto)
A_SU, A_GIU = 0.3, 0.27                  # braccio, avambraccio
_MESH = {}


def _m(chiave, fz):
    if chiave not in _MESH:
        _MESH[chiave] = fz()
    return _MESH[chiave]


# =========================== IL CORPO (mesh condivise) ===========================
def loft(bm, sezioni, n=20, esp=2.6):
    """Anelli superellittici (z, y, mezza larghezza, mezza profondita') uniti, con i tappi."""
    anelli = []
    for z, y, hw, hd in sezioni:
        r = []
        for k in range(n):
            a = 2 * math.pi * k / n
            c, s = math.cos(a), math.sin(a)
            x = hw * math.copysign(abs(c) ** (2 / esp), c)
            yy = hd * math.copysign(abs(s) ** (2 / esp), s)
            r.append(bm.verts.new((x, y + yy, z)))
        anelli.append(r)
    for i in range(len(anelli) - 1):
        A, B = anelli[i], anelli[i + 1]
        for k in range(n):
            bm.faces.new((A[k], A[(k + 1) % n], B[(k + 1) % n], B[k]))
    bm.faces.new(list(reversed(anelli[0])))
    bm.faces.new(anelli[-1])


def busto_mesh(in_piedi=False):
    def f():
        P = Pezzi(); dz = 0.43 if in_piedi else 0.0
        sez = [(0.46, 0.05, 0.17, 0.13), (0.6, 0.045, 0.165, 0.12), (0.78, 0.035, 0.175, 0.12), (0.93, 0.03, 0.2, 0.118),
               (1.01, 0.03, 0.215, 0.105), (1.055, 0.03, 0.18, 0.09), (1.08, 0.03, 0.09, 0.06), (1.12, 0.03, 0.06, 0.05)]
        P(M.abito(), loft, [(z + dz, y, w, d) for z, y, w, d in sez], 24, liscio=True)
        # il risvolto della giacca e i bottoni: un filo di lucido sul davanti
        for s in (-1, 1):
            v = P(M.semplice('raso', '#050505', 0.25), bm_cubo, 0.05, 0.012, 0.3, (0, 0, 0))
            P.muovi(v, trasla((s * 0.05, -0.085, 0.92 + dz)) @ Matrix.Rotation(s * 0.35, 4, 'Y'))
        for k in range(2):
            P(M.semplice('raso', '#050505', 0.25), bm_sfera, 0.01, 8, 6, (0, -0.122, 0.66 + dz + k * 0.09))
        if in_piedi:
            # la falda della giacca sotto la vita, le code del frac dietro
            P(M.abito(), loft, [(0.92, 0.05, 0.17, 0.13), (0.84, 0.055, 0.18, 0.135), (0.78, 0.06, 0.185, 0.14)], 24, liscio=True)
            for s in (-1, 1):
                v = P(M.abito(), bm_cubo, 0.13, 0.025, 0.42, (0, 0, 0))
                P.muovi(v, trasla((s * 0.075, 0.17, 0.7)) @ Matrix.Rotation(0.12, 4, 'X') @ Matrix.Rotation(-s * 0.08, 4, 'Y'))
            # le gambe (i pantaloni): dall'anca, il ginocchio appena avanti, alla caviglia
            for s in (-1, 1):
                P(M.abito(), bm_tubo, [(s * 0.095, 0.05, 0.98), (s * 0.1, 0.03, 0.75), (s * 0.105, 0.015, 0.5), (s * 0.11, 0.035, 0.25), (s * 0.11, 0.045, 0.08)],
                  lambda q: 0.088 - 0.035 * q, 16, tappi=True, liscio=True)
                P(M.lacca_nera('scarpe'), bm_sfera, 1, 12, 8, (s * 0.11, -0.03, 0.04), (0.055, 0.13, 0.045), liscio=True)
        return P.mesh('busto_piedi' if in_piedi else 'busto')
    return _m(('busto', in_piedi), f)


def segmento_mesh(nome, L, r1, r2, mat):
    """Un pezzo di arto lungo +Z (da 0 a L), con le estremita' tonde."""
    def f():
        P = Pezzi()
        P(mat, bm_cilindro, r1, r2, L, 14, (0, 0, L / 2), tappi=False, liscio=True)
        P(mat, bm_sfera, r1, 14, 8, (0, 0, 0), liscio=True)
        P(mat, bm_sfera, r2, 14, 8, (0, 0, L), liscio=True)
        return P.mesh(nome)
    return _m(nome, f)


def mano_mesh():
    def f():
        P = Pezzi(); p = M.pelle()
        P(p, bm_sfera, 1, 12, 8, (0, 0, 0.05), (0.042, 0.02, 0.06), liscio=True)      # il palmo
        v = P(p, bm_sfera, 1, 8, 6, (0, 0, 0), (0.012, 0.012, 0.035), liscio=True)    # il pollice
        P.muovi(v, trasla((0.035, -0.01, 0.035)) @ Matrix.Rotation(0.6, 4, 'Y'))
        P(M.semplice('polsino', '#d8d4cc', 0.6), bm_cilindro, 0.04, 0.04, 0.02, 12, (0, 0, -0.005))
        return P.mesh('mano')
    return _m('mano', f)


def occhio_mesh():
    def f():
        P = Pezzi()
        P(M.occhio(), bm_sfera, 0.19, 40, 24, (0, 0, 0), liscio=True)
        return P.mesh('occhio')
    return _m('occhio', f)


def margherita_mesh():
    """La testa del direttore: una margherita (guarda -Y come gli occhi). Cuore giallo, due giri di petali, un pezzo di stelo."""
    def f():
        P = Pezzi()
        bianco = M.semplice('petalo', '#f2eee2', 0.55)
        giallo = M.semplice('cuore_margherita', '#e2a018', 0.75)
        verde = M.semplice('stelo', '#4c7a2c', 0.6)
        P(giallo, bm_sfera, 1, 24, 14, (0, -0.02, 0), (0.075, 0.045, 0.075), liscio=True)
        for giro, (n, lung, larg, sfasa, cupo, dy) in enumerate(((18, 0.11, 0.028, 0.0, 0.22, 0.0), (18, 0.095, 0.026, 0.5, 0.36, -0.012))):
            for k in range(n):
                a = (k + sfasa) / n * 2 * math.pi + R.uniform(-0.05, 0.05)
                v = P(bianco, bm_sfera, 1, 10, 6, (0, 0, 0), (larg, 0.008, lung * R.uniform(0.92, 1.06)), liscio=True)
                P.muovi(v, Matrix.Rotation(a, 4, 'Y') @ trasla((0, dy, 0.06)) @ Matrix.Rotation(cupo + R.uniform(-0.06, 0.06), 4, 'X') @ trasla((0, 0, lung * 0.95)))
        P(verde, bm_sfera, 1, 18, 10, (0, 0.03, 0), (0.07, 0.03, 0.07), liscio=True)      # il calice verde, dietro
        P(verde, bm_cilindro, 0.022, 0.026, 0.2, 10, (0, 0.03, -0.12))
        P.muovi(list(P.bm.verts), trasla((0, 0, 0.1)))      # il fiore sta piu' su del collo: lo stelo ci entra
        return P.mesh('margherita')
    return _m('margherita', f)


def scarpa_mesh():
    return _m('scarpa', lambda: (lambda P: (P(M.lacca_nera('scarpe'), bm_sfera, 1, 12, 8, (0, -0.05, 0.035), (0.05, 0.12, 0.04), liscio=True), P.mesh('scarpa'))[1])(Pezzi()))


# =========================== LA CINEMATICA ===========================
def gomito(spalla, polso, polo, a=A_SU, b=A_GIU):
    S_, H = Vector(spalla), Vector(polso)
    d = (H - S_).length
    d = min(max(d, abs(a - b) + 0.01), (a + b) * 0.995)
    u = (H - S_).normalized()
    ca = (a * a + d * d - b * b) / (2 * a * d)
    sa = math.sqrt(max(0.0, 1 - ca * ca))
    p = Vector(polo) - S_
    v = (p - u * p.dot(u))
    v = v.normalized() if v.length > 1e-6 else Vector((0, 0, -1))
    E = S_ + u * a * ca + v * a * sa
    H2 = S_ + u * d            # se il bersaglio era troppo lontano, la mano si ferma dove arriva
    return E, H2


def tra(nome, me, a, b, padre, coll, L):
    """Un segmento lungo L messo da a a b (lo stira quel poco che serve)."""
    a, b = Vector(a), Vector(b)
    d = b - a
    ob = oggetto(nome, me, None, coll, padre=padre)
    ob.matrix_basis = trasla(a) @ base(d) @ Matrix.Diagonal((1, 1, max(d.length, 0.01) / L, 1))
    return ob


def assi_x(x, su):
    x = Vector(x).normalized(); z = Vector(su); z = (z - x * z.dot(x)).normalized(); y = z.cross(x)
    return Matrix((x, y, z)).transposed().to_4x4()


# =========================== IL MUSICISTA ===========================
class Musicista:
    def __init__(self, coll, n, strumento, pos, z, verso=None, in_piedi=False, ruota=None, chinato=0.0, sedia=True, leggio=True, apertura=0.0):
        self.coll, self.nome = coll, 'M%02d_%s' % (n, strumento)
        self.in_piedi = in_piedi
        x, y = pos
        if ruota is None:      # guarda il direttore (o il punto verso)
            tx, ty = verso if verso else PODIO
            ruota = math.atan2(tx - x, -(ty - y))
        self.root = vuoto(self.nome, coll, (x, y, z), (0, 0, ruota))
        self.root['strumento'] = strumento
        self.Rinv = Matrix.Rotation(-ruota, 4, 'Z') @ trasla((-x, -y, -z))
        dz = 0.43 if in_piedi else 0.0
        self.dz = dz
        # il busto, un po' chinato in avanti (ruota attorno alle anche)
        self.chino = Matrix.Translation((0, 0.05, 0.5 + dz)) @ Matrix.Rotation(-chinato, 4, 'X') @ Matrix.Translation((0, -0.05, -0.5 - dz))
        self.root['chinato'] = chinato; self.root['dz'] = dz; self.root['in_piedi'] = int(in_piedi)
        b = oggetto(self.nome + '_busto', busto_mesh(in_piedi), None, coll, padre=self.root)
        b.matrix_basis = self.chino
        self.spalle = [self.chino @ Vector((s * 0.205, 0.03, 1.0 + dz)) for s in (-1, 1)]   # [destra, sinistra]
        self.collo = self.chino @ Vector((0, 0.03, 1.12 + dz))
        if not in_piedi:
            self.gambe(apertura)
        if sedia and not in_piedi:
            oggetto(self.nome + '_sedia', S.sedia_mesh(), None, coll, padre=self.root)
        if leggio:
            oggetto(self.nome + '_leggio', S.leggio_mesh(), None, coll, (0.05, -0.78, 0), (0, 0, R.uniform(-0.15, 0.15)), padre=self.root)

    def gambe(self, apertura=0.0):
        for s, lato in ((-1, 'dx'), (1, 'sx')):
            anca = Vector((s * 0.1, 0.06, 0.5))
            gin = Vector((s * (0.12 + apertura), -0.36, 0.52))
            cav = Vector((s * (0.13 + apertura * 0.8), -0.42, 0.09))
            tra(self.nome + '_coscia_' + lato, segmento_mesh('coscia', 0.42, 0.078, 0.064, M.abito()), anca, gin, self.root, self.coll, 0.42)
            tra(self.nome + '_stinco_' + lato, segmento_mesh('stinco', 0.44, 0.06, 0.048, M.abito()), gin, cav, self.root, self.coll, 0.44)
            oggetto(self.nome + '_scarpa_' + lato, scarpa_mesh(), None, self.coll, tuple(cav - Vector((0, 0, 0.06))), padre=self.root)

    def occhio(self, jitter=0.12, testa=None):
        c = self.collo + Vector((0, -0.01, 0.14))
        ob = oggetto(self.nome + '_occhio', testa or occhio_mesh(), None, self.coll, tuple(c), padre=self.root)
        bersaglio = (self.Rinv @ CAMERA_OCCHI) - c
        bersaglio += Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-0.5, 0.5))) * jitter * bersaglio.length
        ob.rotation_euler = bersaglio.to_track_quat('-Y', 'Z').to_euler()
        return ob

    def braccia(self, mano_dx, mano_sx, polo_dx=None, polo_sx=None):
        """mano_*: dove va il polso (nel sistema del musicista)."""
        for i, (lato, H, polo) in enumerate((('dx', mano_dx, polo_dx), ('sx', mano_sx, polo_sx))):
            s = -1 if lato == 'dx' else 1
            Sp = self.spalle[i]
            polo = Vector(polo) if polo else Sp + Vector((s * 0.35, 0.1, -0.35))
            E, H2 = gomito(Sp, H, polo)
            tra(self.nome + '_braccio_%s_su' % lato, segmento_mesh('braccio_su', A_SU, 0.055, 0.046, M.abito()), Sp, E, self.root, self.coll, A_SU)
            tra(self.nome + '_braccio_%s_giu' % lato, segmento_mesh('braccio_giu', A_GIU, 0.046, 0.038, M.abito()), E, H2, self.root, self.coll, A_GIU)
            m = oggetto(self.nome + '_mano_' + lato, mano_mesh(), None, self.coll, padre=self.root)
            m.matrix_basis = trasla(H2) @ base(H2 - E, (0, 0, 1))
            self.root['mano_' + lato] = list(H2)
            self.root['spalla_' + lato] = list(Sp)
            self.root['polo_' + lato] = list(polo)
            self.root['gomito_' + lato] = list(E)

    def pezzo(self, nome, me, matrice, scala=None):
        ob = oggetto(self.nome + '_' + nome, me, None, self.coll, padre=self.root)
        ob.matrix_basis = matrice if scala is None else matrice @ Matrix.Diagonal((*scala, 1))
        return ob


def bocca(mu):
    """Dove l'imboccatura tocca l'occhio: in basso davanti."""
    return mu.collo + Vector((0, -0.17, 0.05))


# =========================== GLI STRUMENTI IN MANO ===========================
def suona_archi(mu, tipo, colpo=None):
    me, P = S.archi_mesh(tipo)
    colpo = R.uniform(0.15, 0.55) if colpo is None else colpo
    if tipo in ('violino', 'viola'):
        coda = mu.collo + Vector((0.07, -0.1, -0.07))
        d = Vector((0.5, -0.85, -0.12)).normalized()
        fac = Vector((-0.4, 0.0, 1.0)).normalized()
    elif tipo == 'violoncello':
        coda = Vector((0.0, -0.4, 0.34))
        d = Vector((0.12, 0.33, 1.0)).normalized()
        fac = Vector((0.0, -1.0, 0.25)).normalized()
    else:
        coda = Vector((0.05, -0.36, 0.38))
        d = Vector((0.18, 0.28, 1.0)).normalized()
        fac = Vector((-0.1, -1.0, 0.2)).normalized()
    Mi = trasla(coda) @ base(d, -fac)
    mu.pezzo('strumento', me, Mi)
    contatto = Mi @ Vector((0, P['faccia'] - 0.005, P['contatto']))
    sx = Mi @ Vector((0.0, 0.03, P['tastiera']))
    b = (Mi.to_3x3() @ Vector((1, 0, 0))).normalized()
    if b.x < 0:
        b = -b
    tallone = contatto - b * (P['arco'] * colpo + 0.02)
    mu.pezzo('arco', S.arco_mesh(P['arco']), trasla(tallone) @ assi_x(b, fac))
    mu.root['corde_contatto'] = list(contatto); mu.root['arco_dir'] = list(b)
    mu.root['arco_L'] = P['arco']; mu.root['colpo'] = colpo; mu.root['arco_faccia'] = list(fac)
    poli = {'violino': ((-0.5, 0.1, -0.1), (0.25, -0.1, -0.4)), 'viola': ((-0.5, 0.1, -0.1), (0.25, -0.1, -0.4)),
            'violoncello': ((-0.5, 0.0, -0.3), (0.5, 0.1, -0.2)), 'contrabbasso': ((-0.5, 0.0, -0.3), (0.5, 0.1, -0.2))}[tipo]
    mu.braccia(tallone + Vector((0, 0.0, 0.03)), sx, mu.spalle[0] + Vector(poli[0]), mu.spalle[1] + Vector(poli[1]))


def suona_fiato(mu, tipo):
    m0 = bocca(mu)
    if tipo == 'tromba':
        Mi = trasla(m0) @ Matrix.Rotation(-0.18, 4, 'X')
        mu.pezzo('strumento', S.tromba_mesh(), Mi)
        mu.braccia(Mi @ Vector((-0.03, -0.18, -0.03)), Mi @ Vector((0.03, -0.24, -0.06)))
    elif tipo == 'trombone':
        Mi = trasla(m0) @ Matrix.Rotation(-0.22, 4, 'X')
        mu.pezzo('strumento', S.trombone_mesh(), Mi)
        mu.braccia(Mi @ Vector((-0.03, -0.42, -0.04)), Mi @ Vector((0.05, -0.08, 0.04)))
    elif tipo == 'corno':
        Mi = trasla(m0) @ Matrix.Rotation(math.radians(-90), 4, 'Z') @ Matrix.Rotation(0.15, 4, 'X')
        mu.pezzo('strumento', S.corno_mesh(), Mi)
        mu.braccia(Mi @ Vector((-0.2, -0.08, -0.12)), Mi @ Vector((0.0, -0.14, 0.12)))
    elif tipo == 'tuba':
        Mi = trasla((0.14, -0.36, 0.5)) @ Matrix.Rotation(math.pi, 4, 'Z')
        mu.pezzo('strumento', S.tuba_mesh(), Mi)
        mu.braccia(Mi @ Vector((0.02, -0.12, 0.5)), Mi @ Vector((-0.18, 0.05, 0.42)))
    elif tipo == 'flauto':
        Mi = trasla(m0 + Vector((0, -0.02, 0))) @ Matrix.Rotation(math.pi, 4, 'Z') @ Matrix.Rotation(-0.12, 4, 'Y') @ Matrix.Rotation(0.25, 4, 'Z')
        mu.pezzo('strumento', S.flauto_mesh(), Mi)
        mu.braccia(Mi @ Vector((0.42, 0.02, -0.02)), Mi @ Vector((0.14, 0.02, -0.02)), None, mu.spalle[1] + Vector((0.2, -0.2, -0.4)))
    elif tipo == 'clarinetto':
        Mi = trasla(m0) @ Matrix.Rotation(-0.55, 4, 'X')
        mu.pezzo('strumento', S.clarinetto_mesh(), Mi)
        mu.braccia(Mi @ Vector((-0.01, -0.03, -0.42)), Mi @ Vector((0.01, -0.03, -0.2)))


def arpista(mu):
    Mi = trasla((0.0, -0.52, 0.0)) @ Matrix.Rotation(-0.18, 4, 'X') @ Matrix.Rotation(R.uniform(-0.1, 0.1), 4, 'Z')
    mu.pezzo('strumento', S.arpa_mesh(), Mi)
    mu.braccia(Mi @ Vector((-0.08, 0.02, 0.95)), Mi @ Vector((0.08, -0.02, 1.05)))


def pianista(mu):
    Mi = trasla((0.0, -0.62, 0.0)) @ Matrix.Rotation(math.pi, 4, 'Z')
    ob = mu.pezzo('strumento', S.piano_mesh(), Mi, (-1, 1, 1))
    mu.braccia(Vector((-0.2, -0.42, 0.82)), Vector((0.18, -0.44, 0.82)))


def direttore(coll):
    x, y = PODIO
    oggetto('PODIO', S.podio_mesh(), None, coll, (x, y, PALCO_Z))
    mu = Musicista(coll, 0, 'direttore', (x, y), PALCO_Z + 0.26, in_piedi=True, ruota=math.pi, sedia=False, leggio=False)
    mu.braccia(Vector((-0.38, -0.38, 1.62)), Vector((0.36, -0.3, 1.5)), mu.spalle[0] + Vector((-0.4, 0.0, -0.1)), mu.spalle[1] + Vector((0.4, 0.0, -0.15)))
    h = Vector(mu.root['mano_dx'])
    mu.pezzo('bacchetta', _m('bacchetta', lambda: (lambda P: (P(M.semplice('bacchetta', '#efe8dc', 0.4), bm_cilindro, 0.004, 0.0015, 0.42, 6, (0, 0, 0.21)), P.mesh('bacchetta'))[1])(Pezzi())),
             trasla(h) @ base(Vector((0.1, -0.6, 0.55))))
    mu.occhio(0.05, margherita_mesh())   # il direttore non ha l'occhio: ha una margherita
    return mu


# =========================== LA PIANTA DELL'ORCHESTRA ===========================
def costruisci(coll):
    n = [1]

    def nuovo(strumento, pos, z, **k):
        mu = Musicista(coll, n[0], strumento, pos, z, **k); n[0] += 1
        return mu

    direttore(coll)
    px, py = PODIO

    def giro(r, a):
        return (px + r * math.cos(math.radians(a)), py + r * math.sin(math.radians(a)))

    file = [
        (2.7, [165 - k * 150 / 9 for k in range(10)], ['violino'] * 5 + ['violoncello'] * 5),
        (4.25, [170 - k * 160 / 13 for k in range(14)], ['violino'] * 7 + ['viola'] * 3 + ['violoncello'] * 4),
        (5.8, [172, 160, 148, 136, 46, 34, 22, 10], ['violino'] * 4 + ['viola', 'viola', 'violoncello', 'violoncello']),
        (5.6, [122, 109, 96, 84, 71, 58], ['viola', 'viola', 'flauto', 'flauto', 'viola', 'viola']),
    ]
    for r, angoli, tipi in file:
        for a, t in zip(angoli, tipi):
            mu = nuovo(t, giro(r, a), PALCO_Z, chinato=R.uniform(0.03, 0.12), leggio=R.random() < 0.75, apertura=0.13 if t == 'violoncello' else 0.0)
            if t in ('violino', 'viola', 'violoncello'):
                suona_archi(mu, t)
            else:
                suona_fiato(mu, t)
            mu.occhio()
    for pos in ((6.9, 3.6), (7.9, 2.8), (8.8, 1.9)):
        mu = nuovo('contrabbasso', pos, PALCO_Z, in_piedi=True, leggio=False)
        suona_archi(mu, 'contrabbasso'); mu.occhio()
    for pos in ((-7.4, 3.3), (-8.4, 2.1)):
        mu = nuovo('arpa', pos, PALCO_Z, leggio=False)
        arpista(mu); mu.occhio()

    def su_gradone(i, x, dy=0.95):
        z, y0, c = GRADONI[i]
        return (x, y0 + c * x * x + dy), z

    for x, t in zip((-3.7, -2.9, -2.1, -1.3, -0.1, 0.7, 1.5, 2.3, 3.1, 3.9), ['corno'] * 4 + ['flauto'] * 2 + ['clarinetto'] * 4):
        pos, z = su_gradone(0, x)
        mu = nuovo(t, pos, z, chinato=0.02)
        suona_fiato(mu, t); mu.occhio()
    for x, t in zip((-3.3, -2.5, -1.7, -0.9, 0.4, 1.3, 2.2, 3.4), ['tromba'] * 4 + ['trombone'] * 3 + ['tuba']):
        pos, z = su_gradone(1, x)
        mu = nuovo(t, pos, z, chinato=0.02)
        suona_fiato(mu, t); mu.occhio()
    # il pianista: di profilo, il piano a sinistra con la coda verso la parete
    pos, z = su_gradone(0, -5.2, 1.1)
    mu = nuovo('piano', pos, z, ruota=math.radians(-90), leggio=False)
    pianista(mu); mu.occhio()

    # ---------------- le percussioni, e chi le suona (in piedi dietro gli strumenti) ----------------
    z3, y3, _ = GRADONI[2]
    yp = y3 + 1.2
    tim = ((-6.5, 0.4), (-5.65, 0.36), (-4.85, 0.32), (-4.15, 0.29))
    for k, (x, r) in enumerate(tim):
        oggetto('P_timpano_%d' % (k + 1), S.timpano_mesh(r), None, coll, (x, yp + (0.25 if k in (0, 3) else 0), z3))
    oggetto('P_campane', S.campane_mesh(), None, coll, (-3.1, yp + 0.3, z3))
    oggetto('P_gong', S.gong_mesh(), None, coll, (-1.75, yp + 0.4, z3))
    oggetto('P_gong_disco', S.gong_disco_mesh(), None, coll, (-1.75, yp + 0.4, z3 + 1.08))
    oggetto('P_batteria', S.batteria_mesh(), None, coll, (0.2, yp, z3))
    oggetto('P_marimba', S.tastiera_perc_mesh('marimba'), None, coll, (2.4, yp + 0.1, z3))
    oggetto('P_vibrafono', S.tastiera_perc_mesh('vibrafono'), None, coll, (4.7, yp + 0.1, z3))
    oggetto('P_grancassa', S.grancassa_mesh(), None, coll, (6.4, yp + 0.2, z3), (0, 0, 0.35))
    for x in (-5.2, 2.4, 4.7):
        oggetto('P_leggio', S.leggio_mesh(), None, coll, (x, yp - 0.75, z3), (0, 0, math.pi))

    def suonatore(tipo, pos, z, mazze, seduto=False):
        """mazze: per la destra e la sinistra (mazza, [(punto, verso, etichetta)...]) oppure None (la mano riposa)."""
        mu = nuovo(tipo, pos, z, ruota=0.0, in_piedi=not seduto, sedia=False, leggio=False, chinato=0.05 if seduto else 0.0)
        R3 = mu.Rinv.to_3x3()
        mani = []
        for i, (lato, mz) in enumerate((('dx', mazze[0]), ('sx', mazze[1]))):
            if mz is None:
                s = -1 if lato == 'dx' else 1
                mani.append(mu.spalle[i] + Vector((s * 0.08, -0.16, -0.5)))
                continue
            (me, L), colpi = mz
            pl = []
            for p, d, tag in colpi:
                pl.append((mu.Rinv @ Vector(p), (R3 @ Vector(d)).normalized(), tag))
            p0, d0, _t = pl[0]
            h = p0 - d0 * L - d0 * 0.1 + Vector((0, 0, 0.12))   # la mano alzata, pronta a colpire
            mani.append(h)
            su = (d0 + Vector((0, 0, 0.9))).normalized()
            mu.pezzo('mazza_' + lato, me, trasla(h) @ base(su))
            mu.root['colpi_' + lato] = [c for p, d, tag in pl for c in (p.x, p.y, p.z, d.x, d.y, d.z)]
            mu.root['tag_' + lato] = '|'.join(tag or '' for p, d, tag in pl)
            mu.root['L_' + lato] = L
        mu.braccia(mani[0], mani[1])
        mu.occhio(0.08)
        return mu

    def verso(da, a, giu=0.5):
        v = Vector((a[0] - da[0], a[1] - da[1], 0)).normalized()
        return tuple((v + Vector((0, 0, -giu))).normalized())

    def bordo(c, r, verso_chi, f=0.65):   # il punto della pelle dalla parte di chi suona
        v = Vector((verso_chi[0] - c[0], verso_chi[1] - c[1], 0)).normalized() * r * f
        return (c[0] + v.x, c[1] + v.y)

    # i timpani: colpisce vicino al bordo dei due in mezzo (la destra sul grande, la sinistra sul piccolo)
    tp = (-5.3, yp + 0.62)
    a = bordo((tim[1][0], yp), tim[1][1], tp); b2 = bordo((tim[2][0], yp), tim[2][1], tp)
    suonatore('timpani', tp, z3, (
        (mazza_mesh('timpani'), [((a[0], a[1], z3 + 0.8), verso((tp[0] - 0.2, tp[1]), a), 'timpano_36'),
                                 ((a[0] - 0.08, a[1] + 0.03, z3 + 0.8), verso((tp[0] - 0.2, tp[1]), a), 'timpano_36')]),
        (mazza_mesh('timpani'), [((b2[0], b2[1], z3 + 0.8), verso((tp[0] + 0.2, tp[1]), b2), 'timpano_32'),
                                 ((b2[0] + 0.06, b2[1] + 0.02, z3 + 0.8), verso((tp[0] + 0.2, tp[1]), b2), 'timpano_32')])))
    # tra le campane e il gong: la destra sulle campane, la sinistra sul gong (da davanti)
    suonatore('gong', (-2.42, yp + 0.25), z3, (
        (mazza_mesh('campane'), [((-3.1 - 0.38 + k * 0.095, yp + 0.28, z3 + 1.58), (0.0, 0.95, -0.3), None) for k in (8, 7, 6)]),
        (mazza_mesh('gong'), [((-1.85, yp + 0.37, z3 + 1.1), (0.33, 0.94, -0.1), 'gong_disco')])))
    # la batteria: seduto sullo sgabello
    kb = (0.2, yp)
    def kit(x, y, z): return (kb[0] + x, kb[1] + y, z3 + z)
    sp_dx, sp_sx = (kb[0] - 0.205, kb[1] + 0.72), (kb[0] + 0.205, kb[1] + 0.72)
    def colpo(p, sp, giu=0.6): return (p, verso(sp, p, giu), None)
    suonatore('batteria', (kb[0], kb[1] + 0.75), z3 + 0.09, (
        (mazza_mesh('batteria'), [colpo(kit(-0.72, 0.4, 0.87), sp_dx), colpo(kit(-0.55, 0.15, 1.27), sp_dx, 0.25), colpo(kit(-0.18, 0.22, 0.84), sp_dx)]),
        (mazza_mesh('batteria'), [colpo(kit(-0.42, 0.35, 0.67), sp_sx), colpo(kit(0.18, 0.22, 0.84), sp_sx), colpo(kit(0.5, 0.35, 0.55), sp_sx, 0.8), colpo(kit(0.55, 0.15, 1.31), sp_sx, 0.25)])),
        seduto=True)
    # marimba e vibrafono: dietro la tastiera, le mani corrono sulle barre
    for tipo, xc, lt in (('marimba', 2.4, 0.55), ('vibrafono', 4.7, 0.45)):
        pos = (xc, yp + 0.72)
        sdx, ssx = (xc - 0.205, yp + 0.69), (xc + 0.205, yp + 0.69)
        pdx = [(xc - lt + k * lt / 4, yp + 0.1, z3 + 0.935) for k in range(5)]
        psx = [(xc + k * lt / 4, yp + 0.1, z3 + 0.935) for k in range(5)]
        suonatore(tipo, pos, z3, ((mazza_mesh('tastiera'), [(p, verso(sdx, p, 0.75), None) for p in pdx]),
                                  (mazza_mesh('tastiera'), [(p, verso(ssx, p, 0.75), None) for p in psx])))
    # la grancassa: di lato, la destra col battente sulla pelle davanti; la sinistra ferma
    suonatore('grancassa', (7.1, yp - 0.3), z3, (
        (mazza_mesh('gong'), [((6.61, yp + 0.063, z3 + 0.95), (-0.343, 0.939, -0.15), 'grancassa'),
                              ((6.58, yp + 0.07, z3 + 0.82), (-0.343, 0.939, -0.05), 'grancassa')]), None))


def mazza_mesh(tipo):
    """Le bacchette delle percussioni: il manico lungo +Z, la testa in cima. Rende (mesh, lunghezza)."""
    L, rt, col = {'timpani': (0.38, 0.034, '#3a0a0a'), 'tastiera': (0.38, 0.026, '#7a1410'), 'batteria': (0.4, 0.0, None),
                  'gong': (0.46, 0.07, '#2a0806'), 'campane': (0.3, 0.04, '#1a1210')}[tipo]
    def f():
        P = Pezzi()
        P(M.semplice('bacchetta', '#efe8dc', 0.4), bm_cilindro, 0.008 if tipo != 'gong' else 0.012, 0.006, L, 8, (0, 0, L / 2))
        if rt:
            P(M.semplice('feltro_' + tipo, col, 0.95), bm_sfera, rt, 14, 8, (0, 0, L), liscio=True)
        return P.mesh('mazza_' + tipo)
    return _m(('mazza', tipo), f), L
