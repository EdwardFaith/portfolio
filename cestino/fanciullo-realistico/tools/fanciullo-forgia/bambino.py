"""IL FANCIULLO, rifatto con Blender: la sagoma del bambino in camicia da notte, chino su quello che tiene in mano.
Il corpo e la testa sono somme di forme morbide (un campo di distanza); la camicia e' stoffa vera, lasciata cadere addosso
con la simulazione; i capelli sono ciocche, una per una. Il gigante nel mare e' la stessa figura.
   python tools/fanciullo-forgia/bambino.py [prova]      -> kaoss3d/stanze/fanciullo.bin  (lo legge stanze/rovina.js)
Misure in metri, nel mondo del sito: y in su, guarda +z. In Blender si passa con (x, -z, y).
Materie: 1 stoffa · 2 capelli · 3 occhio · 4 dentro le orecchie · 6 pelle"""
import tempfile, sys, math, random, json, struct, os
import bpy, numpy as np
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from skimage.measure import marching_cubes
TMP = os.environ.get('FANCIULLO_TMP') or os.path.join(tempfile.gettempdir(), 'fanciullo'); os.makedirs(TMP, exist_ok=True)
random.seed(4); rs = np.random.RandomState(4); PI = math.pi; sin, cos = math.sin, math.cos
# ---------------- le forme morbide
class Forma:
    def __init__(s): s.P = []
    def e(s, c, r, k=.02, g=(0, 0, 0), op=1):              # ellissoide
        a, b, d = g; Rx = np.array([[1, 0, 0], [0, cos(a), -sin(a)], [0, sin(a), cos(a)]]); Ry = np.array([[cos(b), 0, sin(b)], [0, 1, 0], [-sin(b), 0, cos(b)]]); Rz = np.array([[cos(d), -sin(d), 0], [sin(d), cos(d), 0], [0, 0, 1]])
        s.P.append(('e', np.array(c, float), np.array(r, float), Ry @ Rx @ Rz, k, op, np.array(c, float), max(r))); return s
    def c(s, a, b, ra, rb=None, k=.02, op=1):              # cono coi capi tondi
        a, b = np.array(a, float), np.array(b, float); rb = ra if rb is None else rb; s.P.append(('c', a, b, (ra, rb), k, op, (a + b) / 2, np.linalg.norm(b - a) / 2 + max(ra, rb))); return s
    def filo(s, pt, ra, rb, k=.01):
        n = len(pt) - 1
        for i in range(n): s.c(pt[i], pt[i + 1], ra + (rb - ra) * i / n, ra + (rb - ra) * (i + 1) / n, k)
        return s
    def specchio(s, f):
        for q in (-1, 1): f(q)
        return s
    def pelle(s, passo, livello=0, piu=None):
        lo = np.min([p[6] - p[7] for p in s.P if p[5] > 0], 0) - passo * 4; hi = np.max([p[6] + p[7] for p in s.P if p[5] > 0], 0) + passo * 4; n = np.ceil((hi - lo) / passo).astype(int) + 1; D = np.full(n, 9., 'f'); ax = [lo[i] + np.arange(n[i]) * passo for i in range(3)]
        for t, a, b, x, k, op, ce, ra in s.P:
            m = k * 1.5 + passo * 5; i0 = [max(0, int((ce[i] - ra - m - lo[i]) / passo)) for i in range(3)]; i1 = [min(n[i], int((ce[i] + ra + m - lo[i]) / passo) + 2) for i in range(3)]; sl = tuple(slice(p, q) for p, q in zip(i0, i1)); X = np.stack(np.meshgrid(*[ax[i][sl[i]] for i in range(3)], indexing='ij'), -1).astype('f')
            if t == 'e': q = (X - a) @ x; h = np.linalg.norm(q / b, axis=-1); g = np.linalg.norm(q / (b * b), axis=-1); d = h * (h - 1) / np.maximum(g, 1e-6)
            else: ba = b - a; pa = X - a; h = np.clip((pa @ ba) / (ba @ ba + 1e-12), 0, 1); d = np.linalg.norm(pa - h[..., None] * ba, axis=-1) - (x[0] + (x[1] - x[0]) * h)
            o = D[sl]
            if op > 0: h = np.maximum(k - np.abs(o - d), 0) / max(k, 1e-6); D[sl] = np.minimum(o, d) - h * h * k * .25
            else: d = -d; h = np.maximum(k - np.abs(o - d), 0) / max(k, 1e-6); D[sl] = np.maximum(o, d) + h * h * k * .25
        if piu is not None: X = np.stack(np.meshgrid(*ax, indexing='ij'), -1).astype('f'); D = piu(X, D)
        P, F, _, _ = marching_cubes(D, livello, spacing=(passo,) * 3); P = P + lo
        v = np.einsum('ij,ij->i', P[F[:, 0]], np.cross(P[F[:, 1]], P[F[:, 2]])).sum(); return P, F if v > 0 else F[:, ::-1]      # le facce guardano in fuori: serve alla stoffa, ai capelli e alla luce
A = lambda p: (p[0], -p[2], p[1])                          # dal sito a Blender
def oggetto(nome, P, F):
    me = bpy.data.meshes.new(nome); me.from_pydata([A(p) for p in P], [], [tuple(map(int, f)) for f in F]); me.update(); o = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(o); return o
def sfoltisci(o, facce, liscia=0):
    if liscia: m = o.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = liscia
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; e.calc_loop_triangles(); n = len(e.loop_triangles); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, facce / n); d = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(d)); return me
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene

# ================ IL CORPO (la pelle: gambe, piedi, avambracci, mani, collo; sotto la stoffa c'e' tutto)
def corpo():
    s = Forma()
    def lato(q):
        x = q * .056                                         # gambe magre, le ginocchia un po' in dentro, un piede appena girato
        s.c((x, .47, .000), (q * .050, .262, .010), .044, .0305, .05).c((q * .050, .262, .010), (q * .052, .180, -.002), .0285, .0285, .05).c((q * .052, .180, -.002), (q * .053, .062, .004), .0280, .0190, .05).e((q * .050, .266, .025), (.017, .021, .013), .025)
        s.e((q * .053, .036, -.012), (.022, .026, .026), .02).e((q * .058, .026, .038), (.026, .017, .052), .022, (.10, q * .16, 0)).e((q * (.053 + .021), .060, .000), (.007, .009, .009), .010).e((q * (.053 - .021), .064, .004), (.007, .009, .009), .010)
        for i in range(5): t = (i - 2) / 2; r = (.0112, .0088, .0084, .0078, .0072)[i]; bx = q * (.060 - .0185 + i * .0100 + .004); z = .092 - (i * .0052 if i else .001) + (.004 if i == 1 else 0); s.c((bx, .015, z - .018), (bx + q * .001, .0105, z + .004), r * .92, r, .006)
    s.specchio(lato)
    s.e((0, .505, .004), (.088, .070, .068), .05).c((0, .54, .004), (0, .70, .004), .070, .068, .05).e((0, .790, .002), (.084, .096, .062), .05).c((-.078, .880, -.004), (.078, .880, -.004), .036, .036, .04).e((0, .60, .032), (.058, .070, .040), .04)
    s.c((0, .900, -.002), (0, .965, .018), .034, .0315, .03).c((-.018, .905, .030), (-.004, .872, .050), .006, .006, .015).c((.018, .905, .030), (.004, .872, .050), .006, .006, .015)
    def braccio(q):
        sp, go, po = (q * .104, .876, -.002), (q * .146, .700, .010), (q * .066, .726, .166)
        s.c(sp, go, .031, .0235, .03).e((q * .110, .870, .000), (.034, .036, .032), .03).c(go, tuple(go[i] * .45 + po[i] * .55 for i in range(3)), .0245, .0225, .02).c(tuple(go[i] * .45 + po[i] * .55 for i in range(3)), po, .0225, .0150, .02)
        # la mano a conca: il palmo, il pollice col suo monte, quattro dita con le nocche che si chiudono piano
        s.e((q * .046, .722, .200), (.0245, .0115, .030), .014, (-.06, q * -.42, q * .20)).e((q * .060, .726, .196), (.0100, .0125, .023), .012, (0, q * -.35, 0))
        for i in range(4):
            u = i / 3; bx, bz = q * (.0605 - .0440 * u), .222 + .0075 * sin(u * PI) + .004 * u; L = (.0305, .0350, .0335, .0265)[3 - i] if False else (.0265, .0335, .0350, .0305)[i]; dx = -q * .28; r = (.0068, .0074, .0076, .0074)[i]
            p0 = np.array((bx, .721, bz)); d1 = np.array((dx * .6, -.02, 1.)); d1 /= np.linalg.norm(d1); d2 = np.array((dx, .42, 1.)); d2 /= np.linalg.norm(d2); d3 = np.array((dx * 1.2, 1.05, .8)); d3 /= np.linalg.norm(d3); p1 = p0 + d1 * L * .50; p2 = p1 + d2 * L * .34; p3 = p2 + d3 * L * .30
            s.c(p0 - d1 * .012, p1, r * 1.06, r, .007).c(p1, p2, r, r * .92, .003).c(p2, p3, r * .92, r * .78, .003).e(p1, (r * 1.08,) * 3, .003)
        m0, m1, m2, m3 = (q * .072, .733, .186), (q * .078, .747, .212), (q * .072, .760, .232), (q * .064, .770, .245); s.c(m0, m1, .0115, .0090, .012).c(m1, m2, .0088, .0080, .004).c(m2, m3, .0080, .0062, .003)
    s.specchio(braccio); return s
# ================ LA TESTA (l'origine e' in cima al collo). Occhi rossi: (+-.036, .106, .102)
def testa():
    s = Forma()
    s.c((0, -.030, -.008), (0, .045, .000), .0315, .036, .02).e((0, .142, .000), (.080, .086, .094), .02).e((0, .128, .040), (.071, .070, .060), .04).e((0, .070, .056), (.048, .046, .044), .05)
    s.e((0, .034, .078), (.020, .013, .018), .022).c((-.034, .050, .044), (.034, .050, .044), .017, .017, .03)            # il mento, la mandibola
    s.specchio(lambda q: s.e((q * .040, .072, .070), (.024, .022, .022), .026).e((q * .034, .128, .094), (.026, .010, .012), .022).e((q * .035, .104, .094), (.0165, .0125, .012), .008, op=-1).e((q * .0350, .105, .0835), (.0165, .0150, .0150), .006))
    s.c((0, .112, .102), (0, .087, .1165), .0080, .0082, .014).e((0, .084, .1160), (.0100, .0078, .0085), .008).specchio(lambda q: s.e((q * .0090, .0815, .1080), (.0062, .0056, .0075), .006).e((q * .0045, .0772, .1125), (.0024, .0024, .0040), .003, op=-1))
    s.e((0, .0635, .1000), (.0175, .0058, .0095), .007).e((0, .0545, .0975), (.0150, .0062, .0090), .007).c((-.0165, .0592, .1010), (.0165, .0592, .1010), .0016, .0016, .004, op=-1).e((0, .0700, .1040), (.0035, .0050, .0040), .006, op=-1)
    def orecchio(q): s.e((q * .0835, .098, -.006), (.0085, .0275, .0180), .010, (0, q * .35, q * -.10)).e((q * .0905, .100, .000), (.0060, .0195, .0115), .006, (0, q * .35, q * -.10), op=-1).e((q * .0800, .075, .002), (.0065, .0085, .0080), .008)
    s.specchio(orecchio); return s
# ================ IL CONIGLIO BIANCO: raccolto nelle mani, le orecchie basse. Guarda +z, sta su y=0
def coniglio():
    s = Forma()
    s.e((0, .046, -.034), (.0375, .0450, .0500), .02).e((0, .044, .008), (.0300, .0360, .0400), .025).e((0, .030, -.030), (.0400, .0290, .0480), .02).e((0, .062, .024), (.0230, .0270, .0260), .02)
    s.e((0, .0840, .0420), (.0215, .0225, .0270), .012).e((0, .0775, .0640), (.0140, .0135, .0170), .012).specchio(lambda q: s.e((q * .0070, .0740, .0755), (.0075, .0066, .0075), .004).e((q * .0145, .0780, .0560), (.0105, .0100, .0130), .010).e((q * .0205, .0880, .0535), (.0052, .0062, .0070), .003, op=-1).e((q * .0180, .0880, .0530), (.0052, .0056, .0060), .001))
    s.e((0, .0660, .0690), (.0065, .0045, .0070), .005).e((0, .0785, .0825), (.0032, .0024, .0020), .002)
    def lato(q):
        s.e((q * .0290, .0300, -.0420), (.0165, .0270, .0330), .012, (0, 0, q * .1)).e((q * .0310, .0085, -.0180), (.0100, .0078, .0300), .008, (0, q * -.12, 0)).c((q * .0150, .034, .028), (q * .0145, .0075, .0420), .0100, .0068, .008).e((q * .0145, .0062, .0480), (.0072, .0056, .0110), .006)
        for i in range(3): s.e((q * (.0100 + i * .0045), .0052, .0565 - abs(i - 1) * .0012), (.0026, .0036, .0040), .002)
        # l'orecchio: una conca lunga, coricata all'indietro
        p = [(q * .0110, .1010, .0310), (q * .0165, .1180, .0150), (q * .0220, .1280, -.0060), (q * .0265, .1290, -.0290), (q * .0290, .1220, -.0480)]
        for i, r in enumerate((.0066, .0098, .0100, .0072)): s.c(p[i], p[i + 1], r, (.0098, .0100, .0072, .0022)[i], .006)
        for i in range(1, 4): a = np.array(p[i]) + (q * .0075, .0050, .0020); b = np.array(p[min(i + 1, 4)]) + (q * .0070, .0040, .0010); s.c(a, b, (.0055, .0060, .0040)[i - 1], (.0060, .0040, .0010)[i - 1], .004, op=-1)
    s.specchio(lato).e((0, .040, -.0850), (.0135, .0140, .0120), .006); return s

# ================ LA CAMICIA DA NOTTE: un taglio largo, cucito sulle spalle, lasciato cadere sul corpo
def camicia():
    s = Forma(); s.c((0, .885, 0), (0, .62, .000), .068, .088, .05).c((0, .62, .000), (0, .27, -.004), .088, .186, .10).c((-.080, .880, -.003), (.080, .880, -.003), .046, .046, .04)
    s.specchio(lambda q: s.c((q * .098, .874, -.002), (q * .146, .708, .008), .044, .046, .03).c((q * .146, .704, .008), (q * .086, .7235, .136), .042, .037, .016).e((q * .130, .668, .044), (.032, .028, .046), .02)).e((0, .915, .006), (.052, .034, .046), .03)
    P, F = s.pelle(.0062); t = np.arctan2(P[:, 0], P[:, 2]); sm = lambda a, b, v: (lambda k: k * k * (3 - 2 * k))(np.clip((v - a) / (b - a), 0, 1)); y = P[:, 1]
    n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); N = np.zeros_like(P); [np.add.at(N, F[:, k], n) for k in range(3)]; N /= np.linalg.norm(N, axis=1, keepdims=True)
    # quanto un punto e' manica, e a che punto del braccio sta
    seg = [(np.array((.098, .874, -.002)), np.array((.146, .704, .008))), (np.array((.146, .704, .008)), np.array((.086, .7235, .136)))]; Q = P * np.array((1, 1, 1)); Q[:, 0] = np.abs(Q[:, 0]); d0 = np.full(len(P), 9.); s_ = np.zeros(len(P)); base = 0
    for a, b in seg: L = np.linalg.norm(b - a); h = np.clip((Q - a) @ (b - a) / L ** 2, 0, 1); d = np.linalg.norm(Q - a - h[:, None] * (b - a), axis=1); k = d < d0; s_[k] = (base + h * L)[k]; d0[k] = d[k]; base += L
    asse = np.abs(P[:, 0]) / np.interp(y, (.30, .62, .86), (.19, .088, .08)); man = sm(.066, .050, d0) * sm(.80, 1.02, asse) * sm(.60, .66, y); man = np.maximum(man, sm(.072, .055, d0) * sm(.070, .100, P[:, 2]) * sm(.63, .66, y))
    # le pieghe lunghe del corpo: nascono al petto, si aprono verso l'orlo; creste strette e valli larghe
    w = t + .16 * np.sin(y * 9 + 1) + .05 * np.sin(y * 23 + t * 2); cr = lambda v, e: (np.abs(np.sin(v)) ** e) * 2 - 1
    gi = sm(.84, .34, y); pi = .62 * -cr(w * 3.5 + .6 + .5 * np.sin(t * 2), .62) + .34 * -cr(w * 6.5 + 2.1 + np.sin(t * 3 + 1), .7) * sm(.72, .45, y) + .16 * np.sin(w * 19 + 4) * sm(.60, .36, y); A1 = .0016 + .0190 * gi ** 1.35
    # le grinze della manica: corte, di traverso, fitte nell'incavo del gomito
    an = np.arctan2(P[:, 2] - .01, Q[:, 0] - .12); gr = -cr(s_ * 62 + .9 * np.sin(an * 2 + 1) + np.sign(P[:, 0]) * .7, .6) * (.25 + np.exp(-((s_ - .185) / .055) ** 2)) + .4 * np.sin(s_ * 165 + an * 3)
    P = P + N * ((1 - man) * A1 * pi + man * .0044 * gr)[:, None]
    # tira dalle spalle, e il vento del mare che la porta un po' da una parte
    P[:, 1] -= .012 * gi ** 2 * (.5 + .5 * np.sin(t * 2 + .5)); P[:, 0] += .016 * gi ** 2; P[:, 2] -= .014 * gi ** 2
    c = P[F].mean(1); tc = np.arctan2(c[:, 0], c[:, 2]); orlo = .318 + .010 * np.sin(tc * 2 + 1) + .005 * np.sin(tc * 7) + .003 * np.sin(tc * 23) + .060 * np.maximum(0, 1 - np.abs(tc - .95) / .10) + .030 * np.maximum(0, 1 - np.abs(tc + 1.9) / .08)
    via = (c[:, 1] < orlo) | (np.hypot(c[:, 0] / .0445, (c[:, 2] - .008) / .0405) < 1) & (c[:, 1] > .895)
    for q in (-1, 1): d = np.array((q * -.054, .022, .102)); d /= np.linalg.norm(d); via |= ((c - np.array((q * .090, .7225, .124))) @ d > .0022 * np.sin(c[:, 1] * 260 + q)) & (np.linalg.norm(c - np.array((q * .088, .720, .142)), axis=1) < .062)
    F = F[~via]; u, inv = np.unique(F, return_inverse=True); P = P[u]; F = inv.reshape(-1, 3)
    # si tiene il pezzo piu' grande; poi lo scollo e i polsini, cuciti
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    _, l = connected_components(coo_matrix((np.ones(len(F) * 2), (np.r_[F[:, 0], F[:, 1]], np.r_[F[:, 1], F[:, 2]])), (len(P),) * 2), directed=False); g = np.bincount(l).argmax(); F = F[l[F[:, 0]] == g]; u, inv = np.unique(F, return_inverse=True); P = P[u]; F = inv.reshape(-1, 3)
    V_, F_ = [], []
    def anello(ce, a, b, rx, ry, r, n=40, m=7, on=.0):
        o = len(V_); a, b = V(a), V(b); no = a.cross(b).normalized()
        for i in range(n):
            t = i / n * math.tau; rad = a * cos(t) * rx + b * sin(t) * ry; ra = rad.normalized(); rr = r * (1 + .16 * sin(t * 11))
            for j in range(m): h = j / m * math.tau; V_.append(V(ce) + rad + no * (on * sin(t * 3 + 1)) + ra * cos(h) * rr * .7 + no * sin(h) * rr * 1.5)
        for i in range(n):
            for j in range(m): p, q = o + i * m + j, o + i * m + (j + 1) % m; p2, q2 = o + (i + 1) % n * m + j, o + (i + 1) % n * m + (j + 1) % m; F_.extend(((p, p2, q2), (p, q2, q)))
    col = [P[(np.abs(np.arctan2(P[:, 0], P[:, 2] - .008) - q) < .5) & (np.hypot(P[:, 0], P[:, 2] - .008) < .056) & (P[:, 1] > .88)][:, 1].mean() for q in (0,)][0]
    anello((0, col - .001, .008), (1, 0, 0), (0, .10, 1), .0440, .0405, .0048, on=.0012)
    return P, F, np.array([tuple(v) for v in V_]), np.array(F_)

# ================ I CAPELLI: ciocche che partono dalla cima e cadono, spettinate; la frangia, la nuca
def capelli(tb):
    V_, F_ = [], []; n_c = 5; CIMA = V((.010, .215, -.022))
    cr = lambda p: V((p.x, p.y, p.z))
    def ciocca(pt, r0, piatta=.5, seme=0):
        b = len(V_); n = len(pt); su = None
        for i, p in enumerate(pt):
            t = (pt[min(i + 1, n - 1)] - pt[max(i - 1, 0)]).normalized(); f = (p - V((0, .125, 0))).normalized(); u = t.cross(f).normalized(); w = u.cross(t); k = i / (n - 1); r = r0 * (.55 + .75 * sin(min(1, k * 1.6 + .25) * PI * .62)) * (1 - k ** 2.6) + .0003
            for j in range(n_c): a = j / n_c * math.tau; V_.append(p + u * cos(a) * r + w * sin(a) * r * piatta)
        for i in range(n - 1):
            for j in range(n_c): a, c = b + i * n_c + j, b + i * n_c + (j + 1) % n_c; F_.append((a, c, c + n_c)); F_.append((a, c + n_c, a + n_c))
    def fuori(p, dist):                                    # fuori dalla testa, a «dist» dalla pelle
        q, no, _, d = tb.find_nearest(p); s = 1 if (p - q).dot(no) > 0 else -1; d = d * s
        return q + no * dist if d < dist else p
    N = 330
    for i in range(N):
        a = i * 2.39996 + random.uniform(-.1, .1); q = ((i + .5) / N) ** .55; el = q * 1.36; R = .098
        rad = V((sin(el) * cos(a), cos(el), sin(el) * sin(a))); p = V((rad.x * .082, .142 + rad.y * .086, rad.z * .094 - .004)); p = p + (V((0, .125, -.004)) - p) * .02
        dav = max(0, rad.z); die = max(0, -rad.z); lat = abs(rad.x)
        if dav > .62 and p.y < .165: continue              # niente capelli in faccia: la frangia ci cade sopra da sola
        fine = (.120 + .012 * random.random() if dav > .35 else .070 if lat > .75 else .036) + random.uniform(-.014, .014); L = max(.045, (p.y - fine) * (1.10 if die else 1.0) + .020)
        d = V((rad.x * .8, .10, rad.z * .8)) + V((random.uniform(-.45, .45), 0, random.uniform(-.35, .35))) + V((.25, 0, .05)); pt = [p]; n = 8; st = L / n; alza = random.uniform(.0035, .0125) + (.006 if q < .3 else 0)
        if random.random() < .07: alza += .012             # qualcuna sta per aria
        for k in range(n):
            g = (k + 1) / n; d = (d.normalized() + V((0, -.62 - .5 * g, 0)) + V((random.uniform(-.10, .10), 0, random.uniform(-.10, .10)))).normalized(); pt.append(fuori(pt[-1] + d * st, .0025 + alza * (.45 + .55 * sin(g * PI * .8))))
        if fine < .09: pt[-1] += V((rad.x, .1, rad.z)) * random.uniform(-.004, .012)
        ciocca(pt, random.uniform(.0062, .0108), .42)
    return np.array([tuple(v) for v in V_]), np.array(F_)
def pelo(tb, P, N):                                        # il pelo del coniglio: ciuffetti coricati all'indietro, si vedono sul bordo
    V_, F_, N_ = [], [], []
    for i in rs.choice(len(P), 1500, replace=False):
        p, n = V(P[i]), V(N[i])
        if p.y < .006 or (p.z > .066): continue
        t = (V((0, -.35, -1)) - n * V((0, -.35, -1)).dot(n)).normalized(); s = n.cross(t).normalized(); L = random.uniform(.0035, .0070) * (.6 if p.y > .080 else 1); w = L * .15; d = (n * random.uniform(.18, .42) + t + s * random.uniform(-.35, .35)).normalized(); b = len(V_); p0 = p - n * .0008; V_ += [p0 + s * w, p0 - s * w, p0 + n * w * .9, p0 + d * L]; F_ += [(b, b + 2, b + 3), (b + 2, b + 1, b + 3)]; N_ += [n] * 4
    return np.array([tuple(v) for v in V_]), np.array([tuple(v) for v in N_]), np.array(F_), np.zeros(len(V_), int)

# ================ si scrive: posizioni a 16 bit, normali, materia, buio (quanto un punto e' in fondo a una piega)
def dati(me, mat, inv=True):
    me.calc_loop_triangles(); P = np.array([v.co for v in me.vertices]); N = np.array([v.normal for v in me.vertices]); F = np.array([t.vertices for t in me.loop_triangles]); conv = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], -1); return conv(P), conv(N), F, np.full(len(P), mat)
def grezzi(P, F, mat):
    n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); N = np.zeros_like(P); [np.add.at(N, F[:, k], n) for k in range(3)]; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); return P, N, F, np.full(len(P), mat)
def unisci(L):
    b = 0; O = [[], [], [], []]
    for P, N, F, M in L: O[0].append(P); O[1].append(N); O[2].append(F + b); O[3].append(M); b += len(P)
    return [np.concatenate(o) for o in O]
def buio(P, N, F, dist, raggi=24):
    t = BVHTree.FromPolygons([tuple(p) for p in P], [tuple(map(int, f)) for f in F]); out = np.ones(len(P)); g = [(math.sqrt((i + .5) / raggi), i * 2.39996) for i in range(raggi)]
    for i, (p, n) in enumerate(zip(P, N)):
        n = V(n); u = n.orthogonal().normalized(); w = n.cross(u); o = V(p) + n * dist * .03; k = 0
        for r, a in g:
            h = t.ray_cast(o, u * (r * cos(a)) + w * (r * sin(a)) + n * math.sqrt(1 - r * r), dist)
            if h[0] is not None: k += 1 - .5 * h[3] / dist
        out[i] = 1 - k / raggi
    return out
def ordina(P, F):                                          # i triangoli uno dopo l'altro, i punti nell'ordine in cui servono: si comprime molto meglio
    c = P[F].mean(1); lo = P.min(0); q = ((c - lo) / (P.max(0) - lo).max() * 63).astype(np.int64); z = np.zeros(len(F), np.int64)
    for b in range(6):
        for k in range(3): z |= ((q[:, k] >> b) & 1) << (3 * b + k)
    F = F[np.argsort(z, kind='stable')]; u, pr = np.unique(F.reshape(-1), return_index=True); o = u[np.argsort(pr)]; g = np.zeros(len(P), int); g[o] = np.arange(len(o)); F = g[F]; k = F.argmin(1)[:, None]; return o, np.take_along_axis(F, (k + np.arange(3)) % 3, 1)
def piani(a):                                              # differenza dal precedente, poi i byte alti e i bassi separati (come fanno i PNG)
    a = a.astype(np.int64); d = np.diff(a, axis=0, prepend=np.zeros((1, a.shape[1]), np.int64)); d = ((d << 1) ^ (d >> 63)).astype('u4').astype('u2'); return b''.join((d[:, k] & 255).astype('u1').tobytes() + (d[:, k] >> 8).astype('u1').tobytes() for k in range(a.shape[1]))
def scrivi(file, pezzi):
    """[lunghezza][json][deflate]: per ogni pezzo x y z (15 bit), buio+materia, normale ottaedrica, facce. Lo apre forme() in rovina.js"""
    import zlib; T, D = [], []
    for nome, (P, N, F, M), ao in pezzi:
        o, F = ordina(P, F); P, N, M, ao = P[o], N[o], M[o], ao[o]; lo = P.min(0); gr = float((P.max(0) - lo).max()); n = len(P); assert n < 65536, nome
        n1 = N / np.maximum(np.abs(N).sum(1, keepdims=True), 1e-9); s = np.where(n1[:, :2] >= 0, 1, -1); e = np.where(n1[:, 2:] < 0, (1 - np.abs(n1[:, 1::-1])) * s, n1[:, :2]); A_ = np.concatenate([np.round((P - lo) / gr * 16383), np.round(np.clip(ao, 0, 1) * 15)[:, None], np.asarray(M)[:, None], np.round(e * 63) + 63], 1)
        D.append(piani(A_) + piani(F)); T.append(dict(nome=nome, n=n, i=int(F.size), lo=[round(float(x), 6) for x in lo], gr=gr)); print(nome, n, 'punti', len(F), 'triangoli')
    h = json.dumps(T).encode(); h += b' ' * (-len(h) % 4); z = zlib.compressobj(9, zlib.DEFLATED, 15); open(file, 'wb').write(struct.pack('<I', len(h)) + h + z.compress(b''.join(D)) + z.flush()); print(file, os.path.getsize(file) // 1024, 'KB')
if __name__ == '__main__':
    import time; t0 = time.time()
    P, F = corpo().pelle(.0030); pe = oggetto('pelle', P, F); print('corpo', len(P), time.time() - t0)
    P, F, cP, cF = camicia(); ve = oggetto('camicia', P, F); CUCE = grezzi(cP, cF, 1)
    m = ve.modifiers.new('sp', 'SOLIDIFY'); m.thickness = .0030; m.offset = -1
    print('camicia', time.time() - t0)
    # sotto la camicia la pelle non si vede: si toglie
    pe.modifiers.clear(); mp = sfoltisci(pe, 17000, 2); p, n, f, m = dati(mp, 6); c = p[f].mean(1); tieni = (c[:, 1] < .43) | (c[:, 1] > .885) & (np.abs(c[:, 0]) < .042) | (c[:, 2] > .070) & (np.abs(c[:, 0]) < .135); f = f[tieni]; u, inv = np.unique(f, return_inverse=True); pelle = (p[u], n[u], inv.reshape(-1, 3), m[u])
    stoffa = dati(sfoltisci(ve, 15000, 1), 1); C = unisci([pelle, stoffa, CUCE]); print('unito', time.time() - t0)
    P, F = testa().pelle(.0021); te = oggetto('testa', P, F); mt = sfoltisci(te, 7500, 2); testa_ = dati(mt, 6); tb = BVHTree.FromPolygons([tuple(q) for q in testa_[0]], [tuple(map(int, q)) for q in testa_[2]]); cap = grezzi(*capelli(tb), 2); fu = cap[0] - np.array((0, .110, -.006)); fu /= np.linalg.norm(fu, axis=1, keepdims=True); mo = cap[1] * .42 + fu * .72; cap = (cap[0], mo / np.linalg.norm(mo, axis=1, keepdims=True), cap[2], cap[3]); TE = unisci([testa_, cap]); print('testa', time.time() - t0)
    P, F = coniglio().pelle(.0011); co = oggetto('coniglio', P, F); mc = sfoltisci(co, 7000, 2); con = dati(mc, 0); p = con[0]; oc = np.zeros(len(p), bool)
    for q in (-1, 1): oc |= np.linalg.norm((p - np.array((q * .0205, .0880, .0535))) / np.array((.0052, .0062, .0066)), axis=1) < 1.0; con[3][(np.abs(p[:, 0] - q * .0265) < .008) & (p[:, 1] > .112) & (np.abs(con[1][:, 0] * q) > .45) & (con[1][:, 0] * q > 0)] = 4
    con[3][oc] = 3; ta = BVHTree.FromPolygons([tuple(q) for q in p], [tuple(map(int, q)) for q in con[2]]); CO = unisci([con, pelo(ta, p, con[1])])
    pezzi = [('corpo', C, buio(C[0], C[1], C[2], .07)), ('testa', TE, buio(TE[0], TE[1], TE[2], .05)), ('coniglio', CO, buio(CO[0], CO[1], CO[2], .03))]; print('buio', time.time() - t0)
    scrivi('kaoss3d/stanze/fanciullo.bin' if 'prova' not in sys.argv else f'{TMP}/fanciullo.bin', pezzi); np.savez(f'{TMP}/pezzi.npz', **{f'{n}{i}': a for n, d, _ in pezzi for i, a in enumerate(d)}); print(time.time() - t0)
