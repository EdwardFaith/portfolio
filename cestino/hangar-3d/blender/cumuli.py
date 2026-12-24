"""I CUMULI DELL'HANGAR: grovigli di macchine. Cavi (neri, rossi, gialli, blu, verdi) in fasci
che si appoggiano davvero uno sull'altro, guaine corrugate, fascette imbullonate, occhi di vetro
nelle palpebre rivettate (qualcuno acceso), morsetti d'ottone, ingranaggi, alette di raffreddamento,
scatole di derivazione, gomiti di tubo, molle; per terra le matasse e le spine.

Tre forme (A grande, B media, C bassa e larga): hangar.js le rimette 12 volte, girate e scalate,
lungo i muri e negli angoli. Ogni forma: un vuoto 'cumulo_<X>' con un pezzo per materiale
('cumulo_<X>_<materiale>') e i vuoti 'luce_<X>_<n>' sugli occhi accesi. L'occlusione è cotta nei
colori dei vertici (Cycles), niente immagini.
Coordinate Blender di ogni forma: origine al centro della base, -y verso l'hangar, +y verso il muro
(il muro è a y = MURO: dietro non c'è dettaglio), z in su.

Uscita: kaoss3d/hangar/cumuli.glb (computer) e cumuli_lo.glb (telefono, un terzo dei triangoli).
uso: blender -b -P cumuli.py [-- --foto]   (poi: bash comprimi.sh cumuli cumuli_lo)
"""
import os, sys, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comune import *
from mathutils import noise, Quaternion
import numpy as np

azzera()
FOTO = '--foto' in sys.argv
TAU = 2 * math.pi
MURO = 1.0

FORME = {   # semiasse lungo il muro (x), semiasse verso l'hangar (y), altezza, seme
    'A': (1.75, 2.7, 3.2, 11),   # una forma sola: i cumuli sono tre, cumuli.js la gira e la specchia
}

M = dict(
    ferro=materiale('ferro', (0.09, 0.085, 0.08), 0.85, 0.5),
    acciaio=materiale('acciaio', (0.58, 0.59, 0.61), 1.0, 0.3),
    ottone=materiale('ottone', (0.72, 0.56, 0.3), 1.0, 0.35, tex=None),
    rame=materiale('rame', (0.8, 0.42, 0.25), 1.0, 0.32, tex=None),
    plastica=materiale('plastica', (0.03, 0.03, 0.033), 0.1, 0.5, tex=None),
    nero=materiale('cavo_nero', (0.025, 0.025, 0.027), 0.0, 0.55, tex=None),
    rosso=materiale('cavo_rosso', (0.25, 0.03, 0.025), 0.0, 0.5, tex=None),
    giallo=materiale('cavo_giallo', (0.42, 0.3, 0.05), 0.0, 0.5, tex=None),
    blu=materiale('cavo_blu', (0.04, 0.07, 0.16), 0.0, 0.5, tex=None),
    verde=materiale('cavo_verde', (0.12, 0.14, 0.08), 0.0, 0.55, tex=None),
    guaina=materiale('guaina', (0.035, 0.035, 0.035), 0.2, 0.45, tex=None),
    vetro=materiale('vetro_occhio', (0.02, 0.025, 0.03), 0.2, 0.05, tex=None),
    fondo=materiale('occhio_fondo', (0.02, 0.018, 0.016), 0.5, 0.4, tex=None),
    acceso=materiale('occhio_acceso', (1, 0.35, 0.08), 0, 0.5, tex=None, emissione=(1.0, 0.35, 0.08), forza=12),
)
CAVI = ['nero'] * 11 + ['rosso'] * 3 + ['giallo'] * 2 + ['blu'] * 2 + ['verde']
CON_UV = ('ferro', 'acciaio')


# ================================================================ la geometria a mano (veloce): tubi spazzati lungo una linea
class Raccolta:
    """vertici e facce per materiale, poi un oggetto solo per materiale"""
    def __init__(self): self.d = {}
    def aggiungi(self, mat, V, F):
        vv, ff = self.d.setdefault(mat, ([], []))
        o = len(vv); vv.extend(V); ff.extend([tuple(i + o for i in f) for f in F])


def cornici(pts):
    """trasporto parallelo: per ogni punto (tangente, normale, binormale)"""
    T = []
    for i in range(len(pts)):
        a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
        t = (b - a); T.append(t.normalized() if t.length > 1e-9 else Vector((1, 0, 0)))
    n = T[0].cross(Vector((0, 0, 1)))
    if n.length < 1e-3: n = T[0].cross(Vector((0, 1, 0)))
    n.normalize(); out = []
    for i, t in enumerate(T):
        if i: n = (n - t * n.dot(t)); n = n.normalized() if n.length > 1e-6 else t.orthogonal().normalized()
        out.append((t, n, t.cross(n)))
    return out


def spazza(R, mat, pts, raggi, lati=6, profilo=None, tappi=True):
    """un tubo lungo pts; raggi: uno per punto; profilo: [(u, v)] al posto del cerchio"""
    if len(pts) < 2: return
    prof = profilo or [(math.cos(TAU * k / lati), math.sin(TAU * k / lati)) for k in range(lati)]
    n = len(prof); V, F = [], []
    for p, (t, a, b), r in zip(pts, cornici(pts), raggi):
        for u, v in prof: V.append(p + a * (u * r) + b * (v * r))
    for i in range(len(pts) - 1):
        for k in range(n): F.append((i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k))
    if tappi:
        F.append(tuple(range(n))[::-1]); F.append(tuple((len(pts) - 1) * n + k for k in range(n)))
    R.aggiungi(mat, V, F)


def oggetto_da(R, nome_forma):
    obs = []
    for mat, (V, F) in R.d.items():
        me = bpy.data.meshes.new(f'cumulo_{nome_forma}_{mat}'); me.from_pydata([tuple(v) for v in V], [], F); me.validate(); me.update()
        ob = bpy.data.objects.new(me.name, me); collega(ob); ob.data.materials.append(M[mat])
        for p in me.polygons: p.use_smooth = True
        obs.append(ob)
    return obs


# ================================================================ il campo delle altezze: chi viene dopo si appoggia su chi c'è già
class Campo:
    def __init__(self, ax, ay, h, seme):
        self.ax, self.ay, self.h, self.s = ax, ay, h, seme
        self.res = 0.04
        self.x0, self.y0 = -ax * 1.7, -ay * 1.7
        self.nx, self.ny = int(ax * 3.4 / self.res) + 1, int((ay * 1.7 + MURO + 0.3) / self.res) + 1
        self.G = np.zeros((self.ny, self.nx))
        for j in range(self.ny):
            for i in range(self.nx):
                self.G[j, i] = self.nucleo(self.x0 + i * self.res, self.y0 + j * self.res)

    def nucleo(self, x, y):
        d2 = (x / self.ax) ** 2 + (y / self.ay) ** 2
        if d2 >= 1: return 0.0
        n = noise.noise(Vector((x * 0.8 + self.s, y * 0.8, 0.5))) * 0.12 + noise.noise(Vector((x * 2.3, y * 2.3 + self.s, 2.0))) * 0.05
        return max(0.0, self.h * (1 - d2) ** 0.5 * (1 + n) - 0.15)

    def normale(self, x, y):
        e = 0.12; gx = (self.nucleo(x + e, y) - self.nucleo(x - e, y)) / (2 * e); gy = (self.nucleo(x, y + e) - self.nucleo(x, y - e)) / (2 * e)
        return Vector((-gx, -gy, 1)).normalized()

    def finestra(self, x, y, r):
        i0 = max(0, int((x - r - self.x0) / self.res)); i1 = min(self.nx, int((x + r - self.x0) / self.res) + 1)
        j0 = max(0, int((y - r - self.y0) / self.res)); j1 = min(self.ny, int((y + r - self.y0) / self.res) + 1)
        return (slice(j0, max(j0 + 1, j1)), slice(i0, max(i0 + 1, i1)))

    def alto(self, x, y, r):
        w = self.finestra(x, y, r); a = self.G[w]
        return float(a.max()) if a.size else 0.0

    def sopra(self, x, y, r, quanto=0.0):
        """dove appoggiare un pezzo: sui cavi, ma mai sopra il groviglio"""
        return min(self.alto(x, y, r), self.nucleo(x, y) + CAPPA + quanto)

    def alza(self, x, y, r, z):
        w = self.finestra(x, y, r)
        if self.G[w].size: self.G[w] = np.maximum(self.G[w], z)


# ================================================================ i pezzi
def bezier(p0, p1, p2, p3, passo=0.07):
    L = (p1 - p0).length + (p2 - p1).length + (p3 - p2).length; n = max(4, int(L / passo))
    out = []
    for i in range(n + 1):
        t = i / n; u = 1 - t
        out.append(p0 * u ** 3 + p1 * 3 * u * u * t + p2 * 3 * u * t * t + p3 * t ** 3)
    return out


CAPPA = 0.32   # quanto può essere spesso il groviglio sopra il nucleo: oltre, i cavi si infilano tra gli altri


def posa(C, linea2d, r, alzo=0.0):
    """da una linea sul pavimento a una linea appoggiata sul cumulo (e alza il campo)"""
    nb = np.array([C.nucleo(p.x, p.y) for p in linea2d])
    z = np.array([C.alto(p.x, p.y, r * 1.15) + r * 0.92 + alzo for p in linea2d])
    z = np.minimum(z, nb + CAPPA + r)
    # un cavo non si infila nelle fessure: si stende (massimo mobile corto, poi media)
    zm = np.array([z[max(0, i - 1):i + 2].max() for i in range(len(z))])
    zs = np.convolve(np.pad(zm, 3, mode='edge'), np.ones(7) / 7, mode='valid')
    z = np.minimum(np.maximum(z, zs - r * 0.5), nb + CAPPA + r * 1.5)
    z = np.maximum(z, r * 0.95)
    pts = [Vector((p.x, p.y, float(zz))) for p, zz in zip(linea2d, z)]
    for p, b in zip(pts, nb): C.alza(p.x, p.y, r * 0.95, min(p.z + r * 0.75, b + CAPPA + r * 2))
    # dentro il muro non serve niente
    while len(pts) > 2 and pts[-1].y > MURO + 0.03 and pts[-2].y > MURO + 0.03: pts.pop()
    while len(pts) > 2 and pts[0].y > MURO + 0.03 and pts[1].y > MURO + 0.03: pts.pop(0)
    return pts


def capo(R, pts, r, inizio):
    """il capo libero di un cavo: il raccordo d'ottone col dado, e il connettore"""
    a, b = (pts[0], pts[1]) if inizio else (pts[-1], pts[-2])
    if a.y > MURO - 0.1 or a.z < r * 1.3: return
    d = (a - b).normalized()
    spazza(R, 'ottone', [a - d * 0.05, a + d * 0.02], [r * 1.4, r * 1.4], 6)
    spazza(R, 'ottone', [a + d * 0.02, a + d * 0.06], [r * 1.7, r * 1.7], 6)
    spazza(R, 'ferro', [a + d * 0.06, a + d * 0.13], [r * 1.1, r * 0.8], 8)


def fascio(R, C, rnd, tipo, n, r, corrugato=False, rho0=None):
    """un fascio di n cavi paralleli sul cumulo; i capi finiscono nel muro o per terra; torna le linee dei cavi"""
    ax, ay = C.ax, C.ay
    def pt(th, rho): return Vector((math.cos(th) * ax * rho, math.sin(th) * ay * rho, 0))
    asse = []
    if tipo in ('fascia', 'base'):   # avvolge il cumulo di traverso, da un lato del muro all'altro, ondeggiando
        if rho0 is None: rho0 = rnd.uniform(0.9, 1.2) if tipo == 'base' else rnd.uniform(0.12, 0.98)
        amp, fq, ph = rnd.uniform(0.03, 0.14 if tipo == 'fascia' else 0.08), rnd.uniform(1.5, 4.0), rnd.uniform(0, TAU)
        al_muro = ay * rho0 > MURO + 0.25
        tw = math.asin(min(1.0, MURO / (ay * max(rho0, 0.05)))) if al_muro else -rnd.uniform(0.05, 0.4)
        th0, th1 = math.pi - tw, 2 * math.pi + tw
        if rnd.random() < 0.5: th0, th1 = th1, th0
        nn = max(8, int(abs(th1 - th0) * ay * rho0 / 0.09))
        for i in range(nn + 1):
            th = th0 + (th1 - th0) * i / nn; rho = max(0.06, rho0 + amp * math.sin(fq * th + ph))
            asse.append(pt(th, rho))
        for estremo in (0, -1):   # se il capo deve arrivare al muro, ci va dritto
            p = asse[estremo]
            if al_muro and p.y < MURO - 0.05:
                q = Vector((p.x * 1.05, MURO + 0.1, 0)); L = (q - p).length; k = max(1, int(L / 0.09))
                seg = [p.lerp(q, j / k) for j in range(1, k + 1)]
                asse = (seg[::-1] + asse) if estremo == 0 else (asse + seg)
    else:   # 'giu': dalla cima giù per il davanti, e fuori sul pavimento, col ricciolo
        th = rnd.uniform(math.pi * 1.15, math.pi * 1.85)
        p0 = Vector((rnd.uniform(-0.3, 0.3) * ax, MURO + 0.1, 0)); p3 = pt(th, rnd.uniform(1.15, 1.4))
        asse = bezier(p0, Vector((rnd.uniform(-0.4, 0.4) * ax, rnd.uniform(-0.2, 0.2) * ay, 0)), pt(th + rnd.uniform(-0.5, 0.5), 0.75), p3)
        fine = asse[-1]; d = (asse[-1] - asse[-2]).normalized(); lato = Vector((-d.y, d.x, 0)) * rnd.choice((-1, 1)); rr = rnd.uniform(0.18, 0.32)
        cen = fine + lato * rr; a_ini = math.atan2(fine.y - cen.y, fine.x - cen.x); verso = rnd.choice((-1, 1))
        for k in range(1, 24):
            a = a_ini + verso * k / 22 * TAU * 1.2; asse.append(cen + Vector((math.cos(a), math.sin(a), 0)) * rr * (1 + k * 0.01))
    linee = []
    for c in range(n):
        off = (c - (n - 1) / 2) * r * 2.12
        lin = []
        for i, p in enumerate(asse):
            d = (asse[min(i + 1, len(asse) - 1)] - asse[max(i - 1, 0)]); d = d.normalized() if d.length > 1e-6 else Vector((1, 0, 0))
            lato = Vector((-d.y, d.x, 0)); w = math.sin(i * 0.21 + c * 1.7) * r * 0.25
            lin.append(p + lato * (off + w))
        pts = posa(C, lin, r)
        mat = 'guaina' if corrugato else rnd.choice(CAVI)
        if corrugato:   # la guaina corrugata: un anello sì e uno no, più largo
            fitti = []
            for a, b in zip(pts, pts[1:]):
                for k in range(3): fitti.append(a.lerp(b, k / 3))
            fitti.append(pts[-1])
            spazza(R, mat, fitti, [r * (1.16 if k % 2 else 0.92) for k in range(len(fitti))], 8)
        else:
            spazza(R, mat, pts, [r] * len(pts), 6 if r < 0.035 else 7)
        capo(R, pts, r * (1.1 if corrugato else 1.0), True); capo(R, pts, r * (1.1 if corrugato else 1.0), False)
        linee.append(pts)
    return linee


def spina(R, p, d):
    """la spina in fondo a un cavo, per terra"""
    t = d.normalized(); a = Vector((-t.y, t.x, 0)); c = p + t * 0.06
    prof = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    spazza(R, 'plastica', [c - t * 0.06, c + t * 0.06], [1, 1], profilo=[(u * 0.04, v * 0.028) for u, v in prof])
    for s in (-1, 1):
        q = c + t * 0.06 + a * (s * 0.016)
        spazza(R, 'ottone', [q, q + t * 0.05], [0.005, 0.005], 5)


def fascetta(R, C, linee, i, rnd):
    """la fascetta di metallo sopra un fascio, coi due bulloni"""
    pp = [l[min(i, len(l) - 1)] for l in linee]
    c = sum(pp, Vector()) / len(pp)
    t = (linee[0][min(i + 1, len(linee[0]) - 1)] - linee[0][max(i - 1, 0)]).normalized()
    lato = (pp[-1] - pp[0]); lato = (lato - t * lato.dot(t)).normalized() if lato.length > 1e-6 else t.cross(Vector((0, 0, 1))).normalized()
    su = t.cross(lato).normalized()
    if su.z < 0: su = -su
    W = (pp[-1] - pp[0]).length / 2 + 0.06; rmax = 0.05
    arco = []
    for k in range(13):
        s = -W + 2 * W * k / 12
        h = max([(q - c).dot(su) + rmax * 0.9 for q in pp if abs((q - c).dot(lato) - s) < rmax * 1.3] or [0.0])
        arco.append(c + lato * s + su * (h + 0.012))
    arco[0] = arco[0] - su * 0.05; arco[-1] = arco[-1] - su * 0.05
    spazza(R, 'acciaio', arco, [1] * len(arco), profilo=[(u * 0.008, v * 0.035) for u, v in [(-1, -1), (1, -1), (1, 1), (-1, 1)]], tappi=True)
    for e in (arco[0], arco[-1]):
        spazza(R, 'acciaio', [e, e + su * 0.04], [0.02, 0.02], 6)


def bullone(R, c, n, s, rnd, tipo=None):
    """viti e bulloni (a testa esagonale, col gambo filettato), dadi, rondelle: pochi triangoli, tanti"""
    tipo = tipo or rnd.choices(['vite', 'dado', 'rondella', 'bullone'], [4, 4, 2, 3])[0]
    t = n.orthogonal().normalized(); t.rotate(Quaternion(n, rnd.uniform(0, TAU)))
    if tipo in ('vite', 'bullone'):   # sdraiata o piantata: la testa, il gambo coi filetti
        if rnd.random() < 0.85: asse, base = (t + n * rnd.uniform(-0.3, 0.3)).normalized(), c + n * s * 0.3   # sdraiata sui cavi
        else: asse, base = (n + t * 0.5).normalized(), c - n * s * 0.9                                         # mezza piantata
        L = s * (2.6 if tipo == 'bullone' else 1.8)
        spazza(R, 'acciaio', [base, base + asse * s * 0.45], [s * 0.62, s * 0.62], 6)
        fil = [base + asse * (s * 0.45 + L * k / 4) for k in range(5)]   # il filetto: quattro creste bastano
        spazza(R, 'acciaio' if tipo == 'vite' else 'ferro', fil, [s * (0.3 if k % 2 else 0.36) for k in range(5)], 5)
        if tipo == 'bullone': spazza(R, 'ottone', [fil[2], fil[3]], [s * 0.6, s * 0.6], 6)   # il dado avvitato
    elif tipo == 'dado':
        q = c + n * s * 0.2; spazza(R, rnd.choice(['acciaio', 'ottone', 'ferro']), [q - n * s * 0.2, q + n * s * 0.25], [s * 0.6, s * 0.6], 6)
    else:
        q = c + n * s * 0.05; spazza(R, 'acciaio', [q, q + n * s * 0.08], [s * 0.7, s * 0.7], 10)


def piastra(R, c, n, rnd):
    """una piastra imbullonata, con le file di bulloni lungo i bordi"""
    w, h = rnd.uniform(0.35, 0.7), rnd.uniform(0.3, 0.55)
    t = n.orthogonal().normalized(); t.rotate(Quaternion(n, rnd.uniform(0, TAU))); b = n.cross(t)
    spazza(R, 'ferro', [c, c + n * 0.035], [1, 1], profilo=[(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)])
    for u in np.linspace(-w / 2 + 0.045, w / 2 - 0.045, max(3, int(w / 0.09))):
        for v in (-h / 2 + 0.045, h / 2 - 0.045):
            q = c + t * u + b * v + n * 0.035; spazza(R, 'acciaio', [q, q + n * 0.022], [0.022, 0.018], 6)
    for v in np.linspace(-h / 2 + 0.13, h / 2 - 0.13, max(1, int(h / 0.1) - 1)):
        for u in (-w / 2 + 0.045, w / 2 - 0.045):
            q = c + t * u + b * v + n * 0.035; spazza(R, 'acciaio', [q, q + n * 0.022], [0.022, 0.018], 6)


def nel_riferimento(obs, c, n, giro):
    """mette pezzi fatti all'origine (asse z) sul punto c, con la z lungo n"""
    q = Vector((0, 0, 1)).rotation_difference(n); Mx = Matrix.Translation(c) @ q.to_matrix().to_4x4() @ Matrix.Rotation(giro, 4, 'Z')
    bpy.context.view_layer.update()
    for o in obs: o.matrix_world = Mx @ o.matrix_world
    return obs


def mandorla(a, b, n=28):
    pts = []
    for k in range(n):
        t = TAU * k / n; s = math.sin(t)
        pts.append(Vector((a * math.cos(t), b * s * abs(s) ** 0.35, 0)))
    return pts


def occhio(c, nrm, a, acceso, rnd, luci, nome_forma):
    """l'occhio: la palpebra di ferro rivettata, l'anello d'ottone, il vetro, dentro il fondo (e il filamento, se acceso)"""
    obs = []
    R = Raccolta()
    m = mandorla(a, a * 0.52)
    for p in m: p.z = 0.03
    spazza(R, 'ferro', m + [m[0], m[1]], [1] * (len(m) + 2), profilo=[(u * 0.045, v * 0.035) for u, v in [(-1, -1), (1, -1), (1, 1), (-1, 1)]], tappi=False)
    mi = mandorla(a * 0.84, a * 0.42)
    for p in mi: p.z = 0.05
    spazza(R, 'ottone', mi + [mi[0], mi[1]], [0.014] * (len(mi) + 2), 5, tappi=False)
    # il sopracciglio: una fascia rivettata sopra
    br = [Vector((a * 1.05 * math.cos(t), a * 0.62 * math.sin(t) + 0.02, 0.05 + 0.04 * math.sin(t))) for t in np.linspace(0.25, math.pi - 0.25, 12)]
    spazza(R, 'ferro', br, [1] * len(br), profilo=[(u * 0.04, v * 0.022) for u, v in [(-1, -1), (1, -1), (1, 1), (-1, 1)]])
    for k in range(14):   # i rivetti
        p = m[(k * 2) % len(m)]; q = Vector((p.x * 1.0, p.y * 1.0, 0.07))
        spazza(R, 'acciaio', [q, q + Vector((0, 0, 0.018))], [0.016, 0.008], 5)
    for t in np.linspace(0.35, math.pi - 0.35, 5):
        q = Vector((a * 1.05 * math.cos(t), a * 0.62 * math.sin(t) + 0.02, 0.075 + 0.04 * math.sin(t)))
        spazza(R, 'acciaio', [q, q + Vector((0, 0, 0.016))], [0.014, 0.007], 5)
    obs += oggetto_da(R, 'o')
    vetro = sfera('vetro', 1.0, (0, 0, 0.02), (a * 0.8, a * 0.4, a * 0.36), M['vetro'], 18, 9); obs.append(vetro)
    fondo = cilindro('fondo', 1.0, 0.03, (0, 0, -0.03), mat=M['fondo'], lati=18); fondo.scale = (a * 0.82, a * 0.4, 1); obs.append(fondo)
    if acceso:
        fil = sfera('filamento', 1.0, (0, 0, 0.04), (a * 0.18, a * 0.12, a * 0.12), M['acceso'], 10, 6); obs.append(fil)
    nel_riferimento(obs, c, nrm, rnd.uniform(-0.25, 0.25))
    if acceso:
        e = bpy.data.objects.new(f'luce_{nome_forma}_{len(luci)}', None); collega(e); e.location = c + nrm * 0.12; luci.append(e)
    return obs


def morsetto(c, nrm, rnd):
    """il morsetto: flangia imbullonata, corpo d'ottone col dado, l'isolante, il polo"""
    s = rnd.uniform(0.8, 1.3)
    o = [cilindro('flangia', 0.16 * s, 0.035, (0, 0, 0.0), mat=M['ferro'], lati=18), cilindro('corpo', 0.075 * s, 0.12 * s, (0, 0, 0.07 * s), mat=M['ottone'], lati=14),
         cilindro('dado', 0.095 * s, 0.045 * s, (0, 0, 0.06 * s), mat=M['ottone'], lati=6), cilindro('isolante', 0.045 * s, 0.09 * s, (0, 0, 0.17 * s), mat=M['plastica'], lati=12, r2=0.035 * s),
         cilindro('polo', 0.012 * s, 0.08 * s, (0, 0, 0.25 * s), mat=M['rame'], lati=6)]
    for k in range(8):
        a = TAU * k / 8; o.append(cilindro('bullone', 0.017 * s, 0.03, (math.cos(a) * 0.125 * s, math.sin(a) * 0.125 * s, 0.02), mat=M['acciaio'], lati=6))
    return nel_riferimento(o, c, nrm, rnd.uniform(0, TAU))


def alette(c, nrm, rnd):
    o = [cubo('base', (0.36, 0.26, 0.04), (0, 0, 0.0), mat=M['acciaio'])]
    for k in range(9): o.append(cubo('aletta', (0.36, 0.012, 0.13), (0, -0.12 + k * 0.03, 0.08), mat=M['acciaio']))
    return nel_riferimento(o, c, nrm, rnd.uniform(0, TAU))


def scatola(c, nrm, rnd):
    o = [cubo('scatola', (0.32, 0.24, 0.17), (0, 0, 0.06), mat=M['ferro'], smusso=0.012), cubo('coperchio', (0.28, 0.2, 0.02), (0, 0, 0.155), mat=M['ferro'], smusso=0.005),
         cilindro('leva', 0.012, 0.1, (0.06, 0.03, 0.2), (0.4, 0, 0), M['acciaio'], 6), cilindro('perno', 0.025, 0.03, (0.06, 0.0, 0.17), mat=M['acciaio'], lati=8)]
    for sx in (-1, 1):
        for sy in (-1, 1): o.append(cilindro('vite', 0.011, 0.015, (sx * 0.12, sy * 0.08, 0.17), mat=M['acciaio'], lati=6))
    o.append(cilindro('pressacavo', 0.035, 0.07, (0.18, 0, 0.05), (0, math.pi / 2, 0), M['ottone'], 6))
    return nel_riferimento(o, c, nrm, rnd.uniform(0, TAU))


def ruota(c, nrm, rnd):
    r = rnd.uniform(0.18, 0.32)
    g = ingranaggio('ingranaggio', r, int(r * 70), 0.05, (0, 0, 0.02), 'z', M['ferro'], 0.25)
    o = [g, cilindro('mozzo', r * 0.25, 0.09, (0, 0, 0.04), mat=M['ottone'], lati=12)]
    return nel_riferimento(o, c, nrm, rnd.uniform(0, TAU))


def gomito(c, nrm, rnd):
    R = Raccolta(); r = 0.055
    pts = [Vector((0, 0, 0)), Vector((0, 0, 0.12))] + [Vector((0.15 - 0.15 * math.cos(a), 0, 0.12 + 0.15 * math.sin(a))) for a in np.linspace(0.1, math.pi / 2, 6)] + [Vector((0.45, 0, 0.27))]
    spazza(R, 'ferro', pts, [r] * len(pts), 10)
    for q in (pts[1], pts[-2]):
        spazza(R, 'ottone', [q - Vector((0, 0, 0.02)) if q is pts[1] else q - Vector((0.02, 0, 0)), q + Vector((0, 0, 0.02)) if q is pts[1] else q + Vector((0.02, 0, 0))], [r * 1.3, r * 1.3], 6)
    o = oggetto_da(R, 'g')
    return nel_riferimento(o, c, nrm, rnd.uniform(0, TAU))


def molla(c, nrm, rnd):
    R = Raccolta(); rr, L, giri = rnd.uniform(0.05, 0.08), rnd.uniform(0.3, 0.6), rnd.randint(7, 12)
    pts = [Vector((L * k / 120, math.cos(TAU * giri * k / 120) * rr, math.sin(TAU * giri * k / 120) * rr + rr)) for k in range(121)]
    spazza(R, 'acciaio', pts, [0.011] * len(pts), 5)
    o = oggetto_da(R, 'm')
    return nel_riferimento(o, c, nrm, rnd.uniform(0, TAU))


# ================================================================ una forma intera
def forma(nome, ax, ay, h, seme, dx):
    rnd = random.Random(seme); C = Campo(ax, ay, h, seme)
    pezzi, luci = [], []
    # il nucleo: lamiera scura sotto tutto
    NK, NA = 30, 72; V, F = [Vector((0, 0, C.nucleo(0, 0)))], []
    for i in range(1, NK + 1):
        for j in range(NA):
            rho = i / NK; a = TAU * j / NA; x, y = math.cos(a) * ax * rho, math.sin(a) * ay * rho
            V.append(Vector((x, min(y, MURO + 0.2), C.nucleo(x, y) - (0.02 if i == NK else 0))))
    for j in range(NA): F.append((0, 1 + j, 1 + (j + 1) % NA))
    for i in range(NK - 1):
        for j in range(NA): a, b = 1 + i * NA + j, 1 + i * NA + (j + 1) % NA; F.append((a, a + NA, b + NA, b))
    me = bpy.data.meshes.new('nucleo'); me.from_pydata([tuple(v) for v in V], [], F); me.update()
    nuc = bpy.data.objects.new('nucleo', me); collega(nuc); nuc.data.materials.append(M['nero'])   # tra un cavo e l'altro: altri cavi, al buio
    for p in me.polygons: p.use_smooth = True
    pezzi.append(nuc)
    # qualche pezzo grosso già nel nucleo (in alto: il groviglio di macchine, come nella foto)
    def punto_libero(zmin, zmax, lontano, presi, davanti=True):
        for _ in range(200):
            a = rnd.uniform(math.pi * 1.02, math.pi * 1.98) if davanti else rnd.uniform(0, TAU); q = rnd.uniform(0.05, 0.92)
            x, y = math.cos(a) * ax * q, math.sin(a) * ay * q
            if y > MURO - 0.3: continue
            z = C.nucleo(x, y)
            if not (zmin * h <= z <= zmax * h): continue
            if any((Vector((x, y)) - p).length < lontano for p in presi): continue
            presi.append(Vector((x, y))); return x, y
        return None
    presi = []
    # i cavi: fasci che avvolgono il cumulo a tutte le altezze, la gonna di matasse alla base, quelli che scendono
    R = Raccolta()
    area = math.pi * ax * ay * 0.8; lunghezza, obiettivo = 0.0, area * 21
    fasci = []; giro = 0
    while lunghezza < obiettivo:
        giro += 1
        tipo = rnd.choices(['fascia', 'base', 'giu'], [9, 2, 1])[0]
        corr = rnd.random() < 0.1
        n = 1 if corr else rnd.choices([1, 2, 3, 4, 5, 6, 7], [2, 3, 3, 3, 3, 2, 1])[0]
        r = rnd.uniform(0.07, 0.1) if corr else rnd.choice([0.032, 0.04, 0.048, 0.048, 0.056, 0.066])
        rho0 = None
        if tipo == 'fascia': rho0 = math.sqrt(1 - ((((giro * 0.6180339) % 1.0) ** 1.3) * 0.985) ** 2) * 0.97   # le altezze ben distribuite: su una cupola l'area va con l'altezza
        linee = fascio(R, C, rnd, tipo, n, r, corr, rho0)
        lunghezza += sum(sum((a - b).length for a, b in zip(l, l[1:]) if a.y < MURO) for l in linee)
        if n >= 3: fasci.append(linee)
        if tipo == 'giu' and rnd.random() < 0.5:
            l = linee[0]; spina(R, l[-1], l[-1] - l[-2])
    for linee in fasci:   # le fascette
        L = len(linee[0])
        for t in rnd.sample([0.2, 0.35, 0.5, 0.65, 0.8], rnd.randint(1, 3)):
            i = int(L * t)
            if linee[0][i].z > 0.25 and linee[0][i].y < MURO - 0.2: fascetta(R, C, linee, i, rnd)
    pezzi += oggetto_da(R, nome)
    # in cima, sopra i cavi: il groviglio di macchine (morsetti, alette, scatole, ingranaggi, gomiti)
    for k in range(int(9 * ax * ay / 4.7)):
        xy = punto_libero(0.5, 1.0, 0.42, presi)
        if not xy: continue
        x, y = xy; c = Vector((x, y, C.sopra(x, y, 0.12) - 0.05)); n = C.normale(x, y)
        f = rnd.choice([morsetto, morsetto, morsetto, alette, scatola, ruota, gomito])
        pezzi += f(c, n, rnd); C.alza(x, y, 0.2, c.z + 0.12)
    # gli occhi, grandi, annidati nei cavi: qualcuno acceso
    presi_o = []
    n_occhi = int(11 * ax * ay / 4.7)
    for k in range(n_occhi):
        xy = punto_libero(0.08, 0.8, 0.8, presi_o)
        if not xy: continue
        x, y = xy; a = rnd.uniform(0.3, 0.46) * (1.15 if k < 2 else 1.0)
        c = Vector((x, y, C.sopra(x, y, a * 0.45) - a * 0.12)); n = C.normale(x, y).lerp(Vector((0, -1, 0.25)).normalized(), 0.3).normalized()
        pezzi += occhio(c, n, a, k % 3 == 0, rnd, luci, nome)
    # la bulloneria: piastre imbullonate in cima, viti, bulloni, dadi e rondelle dappertutto, e quelli rotolati giù per terra
    R2 = Raccolta()
    for k in range(int(7 * ax * ay / 4.7)):
        xy = punto_libero(0.35, 1.0, 0.5, presi)
        if not xy: continue
        x, y = xy; z = C.sopra(x, y, 0.3) - 0.01; piastra(R2, Vector((x, y, z)), C.normale(x, y), rnd); C.alza(x, y, 0.3, z + 0.05)
    for k in range(int(260 * ax * ay / 4.7)):
        a_ = rnd.uniform(math.pi * 0.95, math.pi * 2.05); q = math.sqrt(1 - rnd.uniform(0.0, 0.99) ** 2)   # anche questi, uniformi in altezza
        x, y = math.cos(a_) * ax * q, math.sin(a_) * ay * q
        if y > MURO - 0.2: continue
        s_ = rnd.uniform(0.045, 0.1) if rnd.random() < 0.8 else rnd.uniform(0.1, 0.16)
        bullone(R2, Vector((x, y, C.sopra(x, y, 0.05, 0.05) - s_ * 0.25)), C.normale(x, y).lerp(Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), 1)).normalized(), 0.25).normalized(), s_, rnd)
    for k in range(int(70 * ax * ay / 4.7)):   # per terra, attorno
        a_ = rnd.uniform(math.pi * 0.95, math.pi * 2.05); q = rnd.uniform(1.02, 1.5)
        x, y = math.cos(a_) * ax * q, math.sin(a_) * ay * q
        if y > MURO - 0.2: continue
        bullone(R2, Vector((x, y, C.alto(x, y, 0.05))), Vector((0, 0, 1)), rnd.uniform(0.03, 0.06), rnd, rnd.choice(['vite', 'dado', 'dado', 'rondella', 'bullone']))
    pezzi += oggetto_da(R2, nome + 'b')
    # le molle e i morsetti più in basso, tra i cavi
    for k in range(int(6 * ax * ay / 4.7)):
        xy = punto_libero(0.05, 0.55, 0.45, presi)
        if not xy: continue
        x, y = xy; c = Vector((x, y, C.sopra(x, y, 0.1) - 0.04)); n = C.normale(x, y)
        pezzi += (molla if k % 2 else morsetto)(c, n, rnd)
    # un pezzo per materiale
    per_mat = {}
    for o in pezzi:
        fissa(o); per_mat.setdefault(o.data.materials[0].name, []).append(o)
    radice = bpy.data.objects.new('cumulo_' + nome, None); collega(radice)
    finali = []
    for m, lista in per_mat.items():
        u = unisci(f'cumulo_{nome}_{m}', lista); u.parent = radice
        if m in CON_UV: uv_scatola(u, 1.0)
        else:
            while u.data.uv_layers: u.data.uv_layers.remove(u.data.uv_layers[0])
        finali.append(u)
    for e in luci: e.parent = radice
    print('forma', nome, conta_triangoli(finali), 'triangoli,', len(luci), 'occhi accesi')
    radice.location.x = dx
    return radice, finali, luci


forme = {k: forma(k, *v, dx=i * 14.0) for i, (k, v) in enumerate(FORME.items())}

# ================================================================ l'occlusione cotta nei colori dei vertici (col pavimento e il muro, che contano)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 48
pav = cubo('_pav', (60, 30, 0.02), (14, 0, -0.01)); muro = cubo('_muro', (60, 0.1, 8), (14, MURO + 0.05, 4))
bpy.context.view_layer.update()
tutti = [o for _, fin, _ in forme.values() for o in fin]
for o in tutti:
    ca = o.data.color_attributes.new('Col', 'BYTE_COLOR', 'POINT'); o.data.color_attributes.active_color = ca
for o in bpy.context.selected_objects: o.select_set(False)
for o in tutti: o.select_set(True)
bpy.context.view_layer.objects.active = tutti[0]
sc.render.bake.target = 'VERTEX_COLORS'
sc.world = sc.world or bpy.data.worlds.new('mondo')
bpy.ops.object.bake(type='AO')
print('AO cotta')
# un po' meno nera: il bianco resta bianco, le fessure scure ma non nere
for o in tutti:
    ca = o.data.color_attributes['Col']
    for d in ca.data:
        v = d.color[0]; v = 0.22 + 0.78 * v ** 0.9; d.color = (v, v, v, 1)
bpy.data.objects.remove(pav); bpy.data.objects.remove(muro)

for k, (rad, fin, luci) in forme.items(): rad.location.x = 0
bpy.context.view_layer.update()


def esporta_tutto(path):
    obs = [o for rad, fin, luci in forme.values() for o in [rad] + fin + luci]
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in obs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', use_selection=True, export_materials='EXPORT', export_image_format='NONE',
                              export_vertex_color='ACTIVE', export_texcoords=True, export_normals=True, export_apply=True, export_yup=True,
                              export_extras=True, export_cameras=False, export_lights=False, export_animations=False)
    print('esportato', path, os.path.getsize(path) // 1024, 'KB')


esporta_tutto(OUT / 'cumuli.glb')

if FOTO:
    for i, (rad, fin, luci) in enumerate(forme.values()): rad.location.x = (i - 1) * 7.0
    bpy.context.view_layer.update()
    studio(centro=(0, 0, 1.2), distanza=12, alt=12, azim=0, lato=(1800, 900), campioni=40, lente=35)
    cubo('_muro', (30, 0.1, 8), (0, MURO + 0.05, 4), mat=materiale('_m', (0.05, 0.05, 0.055), 0.3, 0.6, tex=None))
    for o in bpy.data.objects:
        if o.name == '_studio': o.scale = (3, 3, 1)
    fotografa('/tmp/claude-0/s/816593007653/scratchpad/cumuli.png')
    for rad, fin, luci in forme.values(): rad.location.x = 0
    bpy.context.view_layer.update()
    for o in bpy.data.objects:
        if o.name in ('_studio', 'cam') or o.type == 'LIGHT': bpy.data.objects.remove(o)

# la versione per il telefono: un terzo dei triangoli (i colori dei vertici restano)
for rad, fin, luci in forme.values():
    for o in fin:
        md = o.modifiers.new('dec', 'DECIMATE'); md.ratio = 0.33; md.use_collapse_triangulate = True
esporta_tutto(OUT / 'cumuli_lo.glb')
print('triangoli telefono', sum(conta_triangoli([o.evaluated_get(bpy.context.evaluated_depsgraph_get()) for o in fin]) for _, fin, _ in forme.values()))
